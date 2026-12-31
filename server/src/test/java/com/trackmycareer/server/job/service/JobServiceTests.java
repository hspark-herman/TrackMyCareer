package com.trackmycareer.server.job.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import com.trackmycareer.server.common.PageResponse;
import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.company.domain.Company;
import com.trackmycareer.server.company.dto.CompanyResponse;
import com.trackmycareer.server.company.repository.CompanyRepository;
import com.trackmycareer.server.draft.repository.DraftRepository;
import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.domain.Job;
import com.trackmycareer.server.job.domain.SalaryCurrency;
import com.trackmycareer.server.job.domain.WorkType;
import com.trackmycareer.server.job.dto.DuplicateJobResponse;
import com.trackmycareer.server.job.dto.JobArchiveRequest;
import com.trackmycareer.server.job.dto.JobRequest;
import com.trackmycareer.server.job.dto.JobResponse;
import com.trackmycareer.server.job.dto.JobFilterRequest;
import com.trackmycareer.server.job.dto.JobSearchRequest;
import com.trackmycareer.server.job.dto.JobStatusRequest;
import com.trackmycareer.server.job.dto.JobSummaryResponse;
import com.trackmycareer.server.job.repository.JobRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class JobServiceTests {

	private static final LocalDate APPLIED = LocalDate.of(2026, 12, 1);

	private static final LocalDateTime DEADLINE = LocalDateTime.of(2026, 12, 31, 18, 0);

	private static final LocalDate RESPONSE = LocalDate.of(2026, 12, 9);

	@Mock
	private JobRepository jobRepository;

	@Mock
	private CompanyRepository companyRepository;

	@Mock
	private DraftRepository draftRepository;

	@InjectMocks
	private JobService jobService;

	@Test
	void findByIdReturnsJobWithCompanyAndExpiry() {
		Job job = job(1L, company(2L, "Acme"));
		job.setDeadline(LocalDateTime.now().minusMinutes(2));
		given(jobRepository.findById(1L)).willReturn(Optional.of(job));

		JobResponse response = jobService.findById(1L);

		assertThat(response.id()).isEqualTo(1L);
		assertThat(response.company()).isEqualTo(new CompanyResponse(2L, "Acme", null, null));
		assertThat(response.expired()).isTrue();
	}

	@Test
	void findByIdThrowsWhenMissing() {
		given(jobRepository.findById(1L)).willReturn(Optional.empty());

		assertThatExceptionOfType(ResourceNotFoundException.class).isThrownBy(() -> jobService.findById(1L));
	}

	@Test
	void findDuplicatesTrimsUrl() {
		given(jobRepository.findAllByJobUrlOrderByIdAsc("https://example.com/1"))
				.willReturn(List.of(job(1L, company(2L, "Acme"))));

		assertThat(jobService.findDuplicates(" https://example.com/1 "))
				.containsExactly(new DuplicateJobResponse(1L, "Developer", "Acme", ApplicationStatus.SAVED));
	}

	@Test
	void searchReturnsSummaries() {
		Job job = job(1L, company(2L, "Acme"));
		LocalDateTime deadline = LocalDateTime.now().minusDays(1);
		job.setDeadline(deadline);
		job.setLocation("Seoul");
		job.setWorkType(WorkType.REMOTE);
		job.setSource("LinkedIn");
		job.setSalaryRange("50M");
		job.setSalary(SalaryCurrency.USD, 100L, 200L);
		given(jobRepository.search(argThat((filter) -> filter.pattern().equals("%acme%")), eq(ApplicationStatus.SAVED),
				eq(false), any(Pageable.class)))
				.willAnswer((invocation) -> new PageImpl<>(List.of(job), invocation.getArgument(3), 11));

		PageResponse<JobSummaryResponse> page = jobService
				.search(new JobFilterRequest(" acme ", null, null, null, null, null),
						new JobSearchRequest(ApplicationStatus.SAVED, null, null, null, null));

		assertThat(page).isEqualTo(new PageResponse<>(List.of(new JobSummaryResponse(1L, "Developer", 2L, "Acme",
				ApplicationStatus.SAVED, null, deadline, true, "Seoul", WorkType.REMOTE,
				"LinkedIn", SalaryCurrency.USD, 100L, 200L, "50M", null)), 0, 10, 11, 2));
	}

	@Test
	void findUpcomingDeadlinesCoversNowThroughTheEndOfTheSeventhDay() {
		Job job = job(1L, company(2L, "Acme"));
		LocalDate today = LocalDate.now();
		given(jobRepository.findUpcomingDeadlines(any(), eq(today.plusDays(8).atStartOfDay()))).willReturn(List.of(job));

		assertThat(jobService.findUpcomingDeadlines()).extracting(JobSummaryResponse::id).containsExactly(1L);
	}

	@Test
	void createSavesEveryField() {
		given(companyRepository.findById(2L)).willReturn(Optional.of(company(2L, "Acme")));
		givenSaveReturnsArgument();

		JobResponse response = jobService.create(fullRequest(2L, ApplicationStatus.APPLIED), null);

		assertAllFields(response);
		assertThat(response.company().id()).isEqualTo(2L);
	}

	@Test
	void createDefaultsToSavedAndLeavesAppliedDateEmpty() {
		given(companyRepository.findById(2L)).willReturn(Optional.of(company(2L, "Acme")));
		givenSaveReturnsArgument();

		JobResponse response = jobService.create(new JobRequest(2L, " Developer ", " ", null, "  ", null, null,
				null, null, null, null, null, null, SalaryCurrency.USD, null, null), null);

		assertThat(response.jobTitle()).isEqualTo("Developer");
		assertThat(response.team()).isNull();
		assertThat(response.jobUrl()).isNull();
		// A currency says nothing without an amount.
		assertThat(response.salaryCurrency()).isNull();
		assertThat(response.appliedStatus()).isEqualTo(ApplicationStatus.SAVED);
		assertThat(response.appliedDate()).isNull();
	}

	@Test
	void createThrowsWhenCompanyIsMissing() {
		given(companyRepository.findById(2L)).willReturn(Optional.empty());

		assertThatExceptionOfType(ResourceNotFoundException.class)
				.isThrownBy(() -> jobService.create(fullRequest(2L, null), null))
				.withMessageContaining("회사(id: 2)");
		verify(jobRepository, never()).saveAndFlush(any());
	}

	@Test
	void updateReplacesEveryFieldAndCompany() {
		given(jobRepository.findById(1L)).willReturn(Optional.of(job(1L, company(2L, "Acme"))));
		given(companyRepository.findById(3L)).willReturn(Optional.of(company(3L, "Globex")));
		givenSaveReturnsArgument();

		JobResponse response = jobService.update(1L, fullRequest(3L, ApplicationStatus.APPLIED));

		assertThat(response.id()).isEqualTo(1L);
		assertThat(response.company().companyName()).isEqualTo("Globex");
		assertAllFields(response);
	}

	@Test
	void updateThrowsWhenMissing() {
		given(jobRepository.findById(1L)).willReturn(Optional.empty());

		assertThatExceptionOfType(ResourceNotFoundException.class)
				.isThrownBy(() -> jobService.update(1L, fullRequest(2L, ApplicationStatus.SAVED)))
				.withMessageContaining("공고(id: 1)");
	}

	@Test
	void becomingAppliedWithoutADateSetsToday() {
		given(jobRepository.findById(1L)).willReturn(Optional.of(job(1L, company(2L, "Acme"))));
		given(companyRepository.findById(2L)).willReturn(Optional.of(company(2L, "Acme")));
		givenSaveReturnsArgument();

		assertThat(jobService.update(1L, requestWithoutAppliedDate(ApplicationStatus.INTERVIEWING)).appliedDate())
				.isNull();
		assertThat(jobService.update(1L, requestWithoutAppliedDate(ApplicationStatus.APPLIED)).appliedDate())
				.isEqualTo(LocalDate.now());
		// The job was applied already, so the date was removed on purpose.
		assertThat(jobService.update(1L, requestWithoutAppliedDate(ApplicationStatus.APPLIED)).appliedDate()).isNull();
		assertThat(jobService.create(requestWithoutAppliedDate(ApplicationStatus.APPLIED), null).appliedDate())
				.isEqualTo(LocalDate.now());
	}

	@ParameterizedTest
	@EnumSource(ApplicationStatus.class)
	void leavingAppliedForAnAnswerSetsTheFirstResponseDate(ApplicationStatus status) {
		Job job = job(1L, company(2L, "Acme"));
		job.setAppliedStatus(ApplicationStatus.APPLIED);
		givenJobCanBeUpdated(job);

		LocalDate date = jobService.update(1L, requestWithoutAppliedDate(status)).firstResponseDate();

		boolean isAnswer = status == ApplicationStatus.INTERVIEWING || status == ApplicationStatus.OFFER
				|| status == ApplicationStatus.REJECTED;
		assertThat(date).isEqualTo(isAnswer ? LocalDate.now() : null);
	}

	@Test
	void keepsTheFirstResponseDateOnceItIsSet() {
		Job job = job(1L, company(2L, "Acme"));
		job.setAppliedStatus(ApplicationStatus.APPLIED);
		job.setFirstResponseDate(RESPONSE);
		givenJobCanBeUpdated(job);

		assertThat(jobService.update(1L, requestWithoutAppliedDate(ApplicationStatus.OFFER)).firstResponseDate())
				.isEqualTo(RESPONSE);
	}

	@Test
	void setsNoFirstResponseDateWithoutAnApplicationToAnswer() {
		givenJobCanBeUpdated(job(1L, company(2L, "Acme")));

		assertThat(jobService.update(1L, requestWithoutAppliedDate(ApplicationStatus.INTERVIEWING)).firstResponseDate())
				.isNull();
	}

	@Test
	void usesWonForAnAmountWithoutACurrencyAndKeepsTheOldSalaryText() {
		Job job = job(1L, company(2L, "Acme"));
		job.setSalaryRange("50-60M");
		givenJobCanBeUpdated(job);

		JobResponse response = jobService.update(1L, new JobRequest(2L, "Developer", null, null, null,
				ApplicationStatus.SAVED, null, null, null, null, null, null, null, null, 50_000_000L, null));

		assertThat(response.salaryCurrency()).isEqualTo(SalaryCurrency.KRW);
		assertThat(response.salaryMin()).isEqualTo(50_000_000L);
		assertThat(response.salaryRange()).isEqualTo("50-60M");
	}

	@Test
	void updateStatusSavesEveryValueAsGivenAndNothingElse() {
		Job job = job(1L, company(2L, "Acme"));
		job.setDeadline(DEADLINE);
		given(jobRepository.findById(1L)).willReturn(Optional.of(job));
		givenSaveReturnsArgument();

		JobResponse rejected = jobService.updateStatus(1L, new JobStatusRequest(ApplicationStatus.REJECTED, APPLIED, RESPONSE));
		assertThat(rejected.appliedStatus()).isEqualTo(ApplicationStatus.REJECTED);
		assertThat(rejected.appliedDate()).isEqualTo(APPLIED);
		assertThat(rejected.firstResponseDate()).isEqualTo(RESPONSE);
		assertThat(rejected.deadline()).isEqualTo(DEADLINE);

		JobResponse undone = jobService.updateStatus(1L, new JobStatusRequest(ApplicationStatus.SAVED, null, null));
		assertThat(undone.appliedStatus()).isEqualTo(ApplicationStatus.SAVED);
		assertThat(undone.appliedDate()).isNull();
		assertThat(undone.firstResponseDate()).isNull();
	}

	@Test
	void archiveKeepsTheFirstTimeAndTheStatus() {
		Job job = job(1L, company(2L, "Acme"));
		job.setAppliedStatus(ApplicationStatus.REJECTED);
		given(jobRepository.findById(1L)).willReturn(Optional.of(job));
		givenSaveReturnsArgument();

		Instant first = jobService.archive(1L, null).archivedAt();

		assertThat(first).isNotNull();
		assertThat(jobService.archive(1L, null).archivedAt()).isEqualTo(first);
		JobResponse restored = jobService.unarchive(1L);
		assertThat(restored.archivedAt()).isNull();
		assertThat(restored.appliedStatus()).isEqualTo(ApplicationStatus.REJECTED);
	}

	@Test
	void archivesWithTheEarlierTimeToUndoRestoring() {
		Job job = job(1L, company(2L, "Acme"));
		given(jobRepository.findById(1L)).willReturn(Optional.of(job));
		givenSaveReturnsArgument();
		Instant earlier = Instant.parse("2026-12-01T00:00:00Z");

		assertThat(jobService.archive(1L, new JobArchiveRequest(earlier)).archivedAt()).isEqualTo(earlier);
	}

	@Test
	void updateKeepsJobArchived() {
		Job job = job(1L, company(2L, "Acme"));
		job.archive(Instant.now());
		given(jobRepository.findById(1L)).willReturn(Optional.of(job));
		given(companyRepository.findById(2L)).willReturn(Optional.of(company(2L, "Acme")));
		givenSaveReturnsArgument();

		assertThat(jobService.update(1L, fullRequest(2L, ApplicationStatus.REJECTED)).archivedAt()).isNotNull();
	}

	@Test
	void deleteRemovesJob() {
		Job job = job(1L, company(2L, "Acme"));
		given(jobRepository.findById(1L)).willReturn(Optional.of(job));

		jobService.delete(1L);

		verify(jobRepository).delete(job);
	}

	@Test
	void deleteThrowsWhenMissing() {
		given(jobRepository.findById(1L)).willReturn(Optional.empty());

		assertThatExceptionOfType(ResourceNotFoundException.class).isThrownBy(() -> jobService.delete(1L));
	}

	private void givenJobCanBeUpdated(Job job) {
		given(jobRepository.findById(1L)).willReturn(Optional.of(job));
		given(companyRepository.findById(2L)).willReturn(Optional.of(job.getCompany()));
		givenSaveReturnsArgument();
	}

	private void givenSaveReturnsArgument() {
		given(jobRepository.saveAndFlush(any(Job.class))).willAnswer((invocation) -> invocation.getArgument(0));
	}

	private static void assertAllFields(JobResponse response) {
		assertThat(response.jobTitle()).isEqualTo("Backend Developer");
		assertThat(response.jobDescription()).isEqualTo("Full posting");
		assertThat(response.jobUrl()).isEqualTo("https://example.com/1");
		assertThat(response.appliedStatus()).isEqualTo(ApplicationStatus.APPLIED);
		assertThat(response.appliedDate()).isEqualTo(APPLIED);
		assertThat(response.deadline()).isEqualTo(DEADLINE);
		assertThat(response.coverLetter()).isEqualTo("Dear team");
		assertThat(response.resumeVersion()).isEqualTo("v2");
		assertThat(response.source()).isEqualTo("LinkedIn");
		assertThat(response.location()).isEqualTo("Seoul");
		assertThat(response.workType()).isEqualTo(WorkType.HYBRID);
		assertThat(response.team()).isEqualTo("Payments");
		assertThat(response.salaryCurrency()).isEqualTo(SalaryCurrency.EUR);
		assertThat(response.salaryMin()).isEqualTo(50_000L);
		assertThat(response.salaryMax()).isEqualTo(60_000L);
	}

	private static JobRequest fullRequest(Long companyId, ApplicationStatus status) {
		return new JobRequest(companyId, "Backend Developer", " Payments ", "Full posting", "https://example.com/1", status,
				APPLIED, DEADLINE, "Dear team", "v2", "LinkedIn", "Seoul", WorkType.HYBRID, SalaryCurrency.EUR, 50_000L,
				60_000L);
	}

	private static JobRequest requestWithoutAppliedDate(ApplicationStatus status) {
		return new JobRequest(2L, "Developer", null, null, null, status, null, null, null, null, null, null, null, null, null,
				null);
	}

	private static Company company(Long id, String name) {
		Company company = new Company(name);
		ReflectionTestUtils.setField(company, "id", id);
		return company;
	}

	private static Job job(Long id, Company company) {
		Job job = new Job(company, "Developer");
		ReflectionTestUtils.setField(job, "id", id);
		return job;
	}
}
