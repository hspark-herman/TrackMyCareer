package com.trackmycareer.server.job.service;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import com.trackmycareer.server.common.PageResponse;
import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.company.domain.Company;
import com.trackmycareer.server.company.dto.CompanyResponse;
import com.trackmycareer.server.company.repository.CompanyRepository;
import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.domain.Job;
import com.trackmycareer.server.job.domain.WorkType;
import com.trackmycareer.server.job.dto.DuplicateJobResponse;
import com.trackmycareer.server.job.dto.JobRequest;
import com.trackmycareer.server.job.dto.JobResponse;
import com.trackmycareer.server.job.dto.JobSearchRequest;
import com.trackmycareer.server.job.dto.JobStatusRequest;
import com.trackmycareer.server.job.dto.JobSummaryResponse;
import com.trackmycareer.server.job.repository.JobRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class JobServiceTests {

	private static final LocalDate APPLIED = LocalDate.of(2026, 12, 1);

	private static final LocalDate DEADLINE = LocalDate.of(2026, 12, 31);

	@Mock
	private JobRepository jobRepository;

	@Mock
	private CompanyRepository companyRepository;

	@InjectMocks
	private JobService jobService;

	@Test
	void findByIdReturnsJobWithCompanyAndExpiry() {
		Job job = job(1L, company(2L, "Acme"));
		job.setDeadline(LocalDate.now().minusDays(1));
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
		job.setDeadline(LocalDate.now().minusDays(1));
		job.setLocation("Seoul");
		job.setWorkType(WorkType.REMOTE);
		job.setSource("LinkedIn");
		job.setSalaryRange("50M");
		given(jobRepository.search(eq("%acme%"), eq(ApplicationStatus.SAVED), eq(false), any(Pageable.class)))
				.willAnswer((invocation) -> new PageImpl<>(List.of(job), invocation.getArgument(3), 11));

		PageResponse<JobSummaryResponse> page = jobService
				.search(new JobSearchRequest(" acme ", ApplicationStatus.SAVED, null, null, null, null));

		assertThat(page).isEqualTo(new PageResponse<>(List.of(new JobSummaryResponse(1L, "Developer", 2L, "Acme",
				ApplicationStatus.SAVED, null, LocalDate.now().minusDays(1), true, "Seoul", WorkType.REMOTE,
				"LinkedIn", "50M", null)), 0, 10, 11, 2));
	}

	@Test
	void findUpcomingDeadlinesCoversTodayThroughSevenDays() {
		Job job = job(1L, company(2L, "Acme"));
		LocalDate today = LocalDate.now();
		given(jobRepository.findAllByAppliedStatusAndArchivedAtIsNullAndDeadlineBetweenOrderByDeadlineAscIdAsc(
				ApplicationStatus.SAVED, today, today.plusDays(7))).willReturn(List.of(job));

		assertThat(jobService.findUpcomingDeadlines()).extracting(JobSummaryResponse::id).containsExactly(1L);
	}

	@Test
	void createSavesEveryField() {
		given(companyRepository.findById(2L)).willReturn(Optional.of(company(2L, "Acme")));
		givenSaveReturnsArgument();

		JobResponse response = jobService.create(fullRequest(2L, ApplicationStatus.APPLIED));

		assertAllFields(response);
		assertThat(response.company().id()).isEqualTo(2L);
	}

	@Test
	void createDefaultsToSavedAndLeavesAppliedDateEmpty() {
		given(companyRepository.findById(2L)).willReturn(Optional.of(company(2L, "Acme")));
		givenSaveReturnsArgument();

		JobResponse response = jobService.create(new JobRequest(2L, " Developer ", null, "  ", null, null, null,
				null, null, null, null, null, null));

		assertThat(response.jobTitle()).isEqualTo("Developer");
		assertThat(response.jobUrl()).isNull();
		assertThat(response.appliedStatus()).isEqualTo(ApplicationStatus.SAVED);
		assertThat(response.appliedDate()).isNull();
	}

	@Test
	void createThrowsWhenCompanyIsMissing() {
		given(companyRepository.findById(2L)).willReturn(Optional.empty());

		assertThatExceptionOfType(ResourceNotFoundException.class)
				.isThrownBy(() -> jobService.create(fullRequest(2L, null)))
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
		assertThat(jobService.create(requestWithoutAppliedDate(ApplicationStatus.APPLIED)).appliedDate())
				.isEqualTo(LocalDate.now());
	}

	@Test
	void updateStatusSavesBothValuesAsGivenAndNothingElse() {
		Job job = job(1L, company(2L, "Acme"));
		job.setDeadline(DEADLINE);
		given(jobRepository.findById(1L)).willReturn(Optional.of(job));
		givenSaveReturnsArgument();

		JobResponse applied = jobService.updateStatus(1L, new JobStatusRequest(ApplicationStatus.APPLIED, APPLIED));
		assertThat(applied.appliedStatus()).isEqualTo(ApplicationStatus.APPLIED);
		assertThat(applied.appliedDate()).isEqualTo(APPLIED);
		assertThat(applied.deadline()).isEqualTo(DEADLINE);

		JobResponse undone = jobService.updateStatus(1L, new JobStatusRequest(ApplicationStatus.SAVED, null));
		assertThat(undone.appliedStatus()).isEqualTo(ApplicationStatus.SAVED);
		assertThat(undone.appliedDate()).isNull();
	}

	@Test
	void archiveKeepsTheFirstTimeAndTheStatus() {
		Job job = job(1L, company(2L, "Acme"));
		job.setAppliedStatus(ApplicationStatus.REJECTED);
		given(jobRepository.findById(1L)).willReturn(Optional.of(job));
		givenSaveReturnsArgument();

		Instant first = jobService.archive(1L).archivedAt();

		assertThat(first).isNotNull();
		assertThat(jobService.archive(1L).archivedAt()).isEqualTo(first);
		JobResponse restored = jobService.unarchive(1L);
		assertThat(restored.archivedAt()).isNull();
		assertThat(restored.appliedStatus()).isEqualTo(ApplicationStatus.REJECTED);
	}

	@Test
	void updateKeepsJobArchived() {
		Job job = job(1L, company(2L, "Acme"));
		job.archive();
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
		assertThat(response.salaryRange()).isEqualTo("50-60M");
	}

	private static JobRequest fullRequest(Long companyId, ApplicationStatus status) {
		return new JobRequest(companyId, "Backend Developer", "Full posting", "https://example.com/1", status, APPLIED,
				DEADLINE, "Dear team", "v2", "LinkedIn", "Seoul", WorkType.HYBRID, "50-60M");
	}

	private static JobRequest requestWithoutAppliedDate(ApplicationStatus status) {
		return new JobRequest(2L, "Developer", null, null, status, null, null, null, null, null, null, null, null);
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
