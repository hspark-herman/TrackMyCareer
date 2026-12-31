package com.trackmycareer.server.job.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Stream;

import com.trackmycareer.server.common.CsvFile;
import com.trackmycareer.server.common.PageResponse;
import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.company.domain.Company;
import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.domain.Job;
import com.trackmycareer.server.job.domain.SalaryCurrency;
import com.trackmycareer.server.job.domain.WorkType;
import com.trackmycareer.server.job.dto.DeadlineFilter;
import com.trackmycareer.server.job.dto.JobFilterRequest;
import com.trackmycareer.server.job.dto.JobOptionResponse;
import com.trackmycareer.server.job.dto.JobSearchRequest;
import com.trackmycareer.server.job.dto.JobStatusCountsResponse;
import com.trackmycareer.server.job.dto.JobSummaryResponse;
import com.trackmycareer.server.note.domain.Note;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.context.annotation.Import;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

/**
 * Runs the search query on PostgreSQL. Rows are rolled back, and every search includes a unique word because the
 * tables may already hold real jobs.
 */
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(JobService.class)
class JobSearchTests {

	private static final LocalDate DAY = LocalDate.of(2027, 1, 10);

	@Autowired
	private TestEntityManager entityManager;

	@Autowired
	private JobService jobService;

	private Company company;

	@BeforeEach
	void createCompany() {
		company = entityManager.persist(new Company("Plain test company 7c1f"));
	}

	@Test
	void searchesTitleCompanyAndNotesIgnoringCase() {
		Job byTitle = job("Dev ZQXWV", null);
		Job byCompany = entityManager.persist(new Job(entityManager.persist(new Company("Zqxwv Inc")), "Dev"));
		Job byNote = job("Dev", null);
		entityManager.persist(new Note(byNote, "Recruiter said zqxwv"));
		job("Dev", null);

		assertThat(ids(search("  zqXwv ", null, null, 0, 10)))
				.containsExactly(byNote.getId(), byCompany.getId(), byTitle.getId());
	}

	@Test
	void jobWithSeveralMatchingNotesAppearsOnce() {
		Job job = job("Dev zqxwv", null);
		entityManager.persist(new Note(job, "zqxwv one"));
		entityManager.persist(new Note(job, "zqxwv two"));
		Job other = job("Other zqxwv", null);

		PageResponse<JobSummaryResponse> firstPage = search("zqxwv", null, null, 0, 1);

		assertThat(ids(firstPage)).containsExactly(other.getId());
		assertThat(firstPage.totalElements()).isEqualTo(2);
		assertThat(firstPage.totalPages()).isEqualTo(2);
		assertThat(ids(search("zqxwv", null, null, 1, 1))).containsExactly(job.getId());
	}

	@Test
	void listsJobsOfCompanyWithArchivedOnesLast() {
		Job first = job("First", null);
		Job archived = job("Archived", null);
		archived.archive(Instant.now());
		Job last = job("Last", null);
		entityManager.persist(new Job(entityManager.persist(new Company("Other company 7c1f")), "Other"));

		assertThat(jobService.findByCompany(company.getId())).extracting(JobSummaryResponse::id)
				.containsExactly(last.getId(), first.getId(), archived.getId());
	}

	@Test
	void doesNotListJobsOfMissingCompany() {
		assertThatExceptionOfType(ResourceNotFoundException.class).isThrownBy(() -> jobService.findByCompany(-1L));
	}

	@Test
	void listsJobsToChooseFromWithoutArchivedOnes() {
		Job second = job("B zqxwv", null);
		Job first = job("A zqxwv", null);
		job("C zqxwv", null).archive(Instant.now());

		assertThat(jobService.findOptions()).filteredOn((option) -> option.jobTitle().endsWith("zqxwv"))
				.extracting(JobOptionResponse::id).containsExactly(first.getId(), second.getId());
	}

	@Test
	void treatsWildcardsAsText() {
		Job percent = job("zqxwv 100%!", null);
		Job underscore = job("zqxwv a_b", null);
		job("zqxwv 1000", null);
		job("zqxwv axb", null);

		assertThat(ids(search("zqxwv 100%", null, null, 0, 10))).containsExactly(percent.getId());
		assertThat(ids(search("100%!", null, null, 0, 10))).contains(percent.getId());
		assertThat(ids(search("zqxwv a_b", null, null, 0, 10))).containsExactly(underscore.getId());
	}

	@Test
	void filtersByStatusTogetherWithSearch() {
		Job applied = job("zqxwv", null);
		applied.setAppliedStatus(ApplicationStatus.APPLIED);
		entityManager.persist(new Note(applied, "zqxwv"));
		job("zqxwv", null);

		assertThat(ids(search("zqxwv", ApplicationStatus.APPLIED, null, 0, 10))).containsExactly(applied.getId());
	}

	@Test
	void sortsByDeadlineWithMissingDeadlinesLast() {
		Job none = job("zqxwv", null);
		Job late = job("zqxwv", DAY.plusDays(1));
		Job early = job("zqxwv", DAY);

		assertThat(ids(search("zqxwv", null, "deadline,asc", 0, 10)))
				.containsExactly(early.getId(), late.getId(), none.getId());
		assertThat(ids(search("zqxwv", null, "deadline,desc", 0, 10)))
				.containsExactly(late.getId(), early.getId(), none.getId());
	}

	@Test
	void pagesDoNotOverlapWhenDeadlinesAreEqual() {
		List<Long> expected = new ArrayList<>();
		for (int i = 0; i < 5; i++) {
			expected.add(job("zqxwv", DAY).getId());
		}

		List<Long> actual = new ArrayList<>();
		for (int page = 0; page < 3; page++) {
			actual.addAll(ids(search("zqxwv", null, "deadline,asc", page, 2)));
		}

		assertThat(actual).containsExactlyInAnyOrderElementsOf(expected);
		assertThat(search("zqxwv", null, null, 3, 2).content()).isEmpty();
	}

	@Test
	void countsMatchingJobsByStatus() {
		Job applied = job("zqxwv", null);
		applied.setAppliedStatus(ApplicationStatus.APPLIED);
		entityManager.persist(new Note(applied, "zqxwv one"));
		entityManager.persist(new Note(applied, "zqxwv two"));
		job("zqxwv", null);
		job("zqxwv", null);
		job("Dev", null);

		JobStatusCountsResponse response = jobService.countByStatus(text(" ZQXWV "));

		assertThat(response.total()).isEqualTo(3);
		assertThat(response.counts()).containsOnlyKeys(ApplicationStatus.values())
				.containsEntry(ApplicationStatus.SAVED, 2L).containsEntry(ApplicationStatus.APPLIED, 1L)
				.containsEntry(ApplicationStatus.OFFER, 0L);
	}

	@Test
	void countsEveryJobWithoutSearch() {
		long before = jobService.countByStatus(text(null)).total();
		job("Dev", null);

		assertThat(jobService.countByStatus(text(" ")).total()).isEqualTo(before + 1);
	}

	@Test
	void listsEverythingWithoutSearch() {
		Job job = job("zqxwv", null);

		assertThat(ids(search(null, null, null, 0, 10))).startsWith(job.getId());
	}

	@Test
	void separatesArchivedJobsFromTheRest() {
		Job active = job("zqxwv", null);
		Job archivedFirst = job("zqxwv", null);
		Job archivedLast = job("zqxwv", null);
		archivedLast.setAppliedStatus(ApplicationStatus.REJECTED);
		ReflectionTestUtils.setField(archivedFirst, "archivedAt", Instant.parse("2026-12-01T00:00:00Z"));
		ReflectionTestUtils.setField(archivedLast, "archivedAt", Instant.parse("2026-12-20T00:00:00Z"));

		assertThat(ids(search("zqxwv", null, null, 0, 10))).containsExactly(active.getId());
		assertThat(ids(jobService.search(text("zqxwv"), new JobSearchRequest(null, "archivedAt,desc", 0, 10, true))))
				.containsExactly(archivedLast.getId(), archivedFirst.getId());
		assertThat(ids(jobService.search(text("zqxwv"), new JobSearchRequest(null, "archivedAt,asc", 0, 10, true))))
				.containsExactly(archivedFirst.getId(), archivedLast.getId());

		JobStatusCountsResponse counts = jobService.countByStatus(text("zqxwv"));
		assertThat(counts.total()).isEqualTo(1);
		assertThat(counts.archived()).isEqualTo(2);
		assertThat(counts.counts()).containsEntry(ApplicationStatus.REJECTED, 0L);
	}

	@Test
	void filtersByCompanySourceAndWorkType() {
		Job match = job("zqxwv", null);
		match.setSource("LinkedIn");
		match.setWorkType(WorkType.REMOTE);
		Job other = entityManager.persist(new Job(entityManager.persist(new Company("Other test company 7c1f")), "zqxwv"));
		other.setSource("LinkedIn jobs");
		other.setWorkType(WorkType.HYBRID);
		Job empty = job("zqxwv", null);

		assertFinds(text("zqxwv"), match, other, empty);
		assertFinds(new JobFilterRequest("zqxwv", company.getId(), null, null, null, null), match, empty);
		assertFinds(new JobFilterRequest("zqxwv", null, "LinkedIn", null, null, null), match);
		assertFinds(new JobFilterRequest("zqxwv", null, null, WorkType.HYBRID, null, null), other);
		assertFinds(new JobFilterRequest("zqxwv", company.getId(), "LinkedIn", WorkType.HYBRID, null, null));
	}

	@Test
	void filtersByPartOfTheLocationAsText() {
		Job seoul = job("zqxwv", null);
		seoul.setLocation("Seoul 성수");
		Job percent = job("zqxwv", null);
		percent.setLocation("100% remote");
		job("zqxwv", null);

		assertFinds(new JobFilterRequest("zqxwv", null, null, null, " seoul ", null), seoul);
		assertFinds(new JobFilterRequest("zqxwv", null, null, null, "성수", null), seoul);
		assertFinds(new JobFilterRequest("zqxwv", null, null, null, "%", null), percent);
	}

	@Test
	void filtersByDeadlineWhateverTheStatus() {
		LocalDate today = LocalDate.now();
		Job none = job("zqxwv", null);
		Job passed = job("zqxwv", null);
		passed.setDeadline(LocalDateTime.now().minusMinutes(1));
		passed.setAppliedStatus(ApplicationStatus.APPLIED);
		Job endOfToday = job("zqxwv", today);
		Job seventhDay = job("zqxwv", today.plusDays(7));
		seventhDay.setAppliedStatus(ApplicationStatus.INTERVIEWING);
		Job eighthDay = job("zqxwv", null);
		eighthDay.setDeadline(today.plusDays(8).atStartOfDay());
		Job thirtiethDay = job("zqxwv", today.plusDays(30));
		job("zqxwv", today.plusDays(31));

		assertFinds(byDeadline(DeadlineFilter.NONE), none);
		assertFinds(byDeadline(DeadlineFilter.PASSED), passed);
		assertFinds(byDeadline(DeadlineFilter.TODAY), endOfToday);
		assertFinds(byDeadline(DeadlineFilter.WITHIN_7_DAYS), endOfToday, seventhDay);
		assertFinds(byDeadline(DeadlineFilter.WITHIN_30_DAYS), endOfToday, seventhDay, eighthDay, thirtiethDay);
	}

	@Test
	void theMinuteOfTheDeadlineStillCounts() {
		Job job = job("zqxwv", null);
		// Tests that start in the last second of a minute would see the next one.
		LocalDateTime minute = LocalDateTime.now().plusSeconds(5).truncatedTo(ChronoUnit.MINUTES);
		job.setDeadline(minute);

		assertFinds(byDeadline(DeadlineFilter.TODAY), job);
		assertFinds(byDeadline(DeadlineFilter.PASSED));
	}

	@Test
	void filtersArchivedJobsAndPagesToo() {
		for (int index = 0; index < 3; index++) {
			job("zqxwv", null).setSource("LinkedIn");
		}
		job("zqxwv", null);
		Job archived = job("zqxwv", null);
		archived.setSource("LinkedIn");
		ReflectionTestUtils.setField(archived, "archivedAt", Instant.parse("2026-12-01T00:00:00Z"));
		JobFilterRequest filter = new JobFilterRequest("zqxwv", null, "LinkedIn", null, null, null);

		PageResponse<JobSummaryResponse> page = jobService.search(filter, new JobSearchRequest(null, null, 1, 2, null));
		assertThat(page.content()).hasSize(1);
		assertThat(page.totalElements()).isEqualTo(3);
		assertThat(ids(jobService.search(filter, new JobSearchRequest(null, null, null, null, true))))
				.containsExactly(archived.getId());
		assertThat(jobService.countByStatus(filter).archived()).isEqualTo(1);
	}

	@Test
	void exportsEveryMatchingJobInTheOrderOfTheList() {
		for (int day = 12; day >= 1; day--) {
			job("zqxwv " + day, DAY.plusDays(day)).setSource("LinkedIn");
		}
		job("zqxwv other source", DAY);
		JobFilterRequest filter = new JobFilterRequest("zqxwv", null, "LinkedIn", null, null, null);

		CsvFile file = jobService.export(filter, new JobSearchRequest(null, "deadline,asc", 1, 2, null));

		assertThat(file.rowCount()).isEqualTo(12);
		assertThat(file.text().lines().skip(1)).hasSize(12).allMatch((line) -> line.startsWith("zqxwv "))
				.first().asString().startsWith("zqxwv 1,");
	}

	@Test
	void exportsEveryValueOfAJob() {
		Job job = job("zqxwv", DAY);
		job.setTeam("결제");
		job.setAppliedStatus(ApplicationStatus.INTERVIEWING);
		job.setAppliedDate(DAY.minusDays(9));
		job.setFirstResponseDate(DAY.minusDays(2));
		job.setSource("지인 추천");
		job.setSalary(SalaryCurrency.KRW, 50_000_000L, null);
		job.setLocation("서울, 성수");
		job.setWorkType(WorkType.ON_SITE);
		job.setJobUrl("https://example.com/1");
		job.setResumeVersion("v2");
		job.setJobDescription("긴 공고 내용");
		job.setCoverLetter("긴 자기소개서");
		Job archived = job("zqxwv", null);
		archived.setDeadline(DAY.atTime(18, 0));
		archived.setSalaryRange("면접 후 협의");
		ReflectionTestUtils.setField(archived, "archivedAt",
				LocalDate.of(2026, 12, 20).atTime(12, 0).atZone(ZoneId.systemDefault()).toInstant());
		String today = LocalDate.now().toString();

		assertThat(jobService.export(text("zqxwv"), new JobSearchRequest(null, null, null, null, null)).text().lines())
				.containsExactly("\uFEFF공고 제목,회사,담당 업무,상태,지원일,첫 회신일,마감일,출처,연봉 최소,연봉 최대,통화,"
						+ "연봉(예전 입력),근무지,근무 형태,공고 URL,이력서 버전,보관일,추가일",
						"zqxwv,Plain test company 7c1f,결제,면접 진행,2027-01-01,2027-01-08,2027-01-10,지인 추천,"
								+ "50000000,,KRW,,\"서울, 성수\",사무실 출근,https://example.com/1,v2,," + today);
		assertThat(jobService.export(text("zqxwv"), new JobSearchRequest(null, null, null, null, true)).text().lines()
				.skip(1)).containsExactly("zqxwv,Plain test company 7c1f,,저장,,,2027-01-10 18:00,,,,,면접 후 협의,,,,,"
						+ "2026-12-20," + today);
	}

	@Test
	void exportsEveryJobWithArchivedOnes() {
		int before = jobService.exportAll().rowCount();
		job("zqxwv", null);
		ReflectionTestUtils.setField(job("zqxwv", null), "archivedAt", Instant.now());

		assertThat(jobService.exportAll().rowCount()).isEqualTo(before + 2);
	}

	@Test
	void listsEverySourceInUseOnce() {
		job("Dev", null).setSource("zqxwv B");
		job("Dev", null).setSource("zqxwv A");
		job("Dev", null).setSource("zqxwv A");
		job("Dev", null).setSource(" ");
		job("Dev", null);

		assertThat(jobService.findSources()).containsSubsequence("zqxwv A", "zqxwv B").doesNotHaveDuplicates()
				.allSatisfy((source) -> assertThat(source).isNotBlank());
	}

	private static JobFilterRequest byDeadline(DeadlineFilter deadline) {
		return new JobFilterRequest("zqxwv", null, null, null, null, deadline);
	}

	private PageResponse<JobSummaryResponse> search(String search, ApplicationStatus status, String sort, int page,
			int size) {
		return jobService.search(text(search), new JobSearchRequest(status, sort, page, size, null));
	}

	private static JobFilterRequest text(String search) {
		return new JobFilterRequest(search, null, null, null, null, null);
	}

	/** Checks that the list and the counts of the tabs agree. */
	private void assertFinds(JobFilterRequest filter, Job... jobs) {
		assertThat(ids(jobService.search(filter, new JobSearchRequest(null, null, null, null, null))))
				.containsExactlyInAnyOrder(Stream.of(jobs).map(Job::getId).toArray(Long[]::new));
		assertThat(jobService.countByStatus(filter).total()).isEqualTo(jobs.length);
	}

	private static List<Long> ids(PageResponse<JobSummaryResponse> page) {
		return page.content().stream().map(JobSummaryResponse::id).toList();
	}

	private Job job(String title, LocalDate deadline) {
		Job job = new Job(company, title);
		job.setDeadline((deadline != null) ? deadline.atTime(23, 59) : null);
		return entityManager.persist(job);
	}
}
