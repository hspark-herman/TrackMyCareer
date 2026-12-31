package com.trackmycareer.server.job.service;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import com.trackmycareer.server.common.PageResponse;
import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.company.domain.Company;
import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.domain.Job;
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

		JobStatusCountsResponse response = jobService.countByStatus(" ZQXWV ");

		assertThat(response.total()).isEqualTo(3);
		assertThat(response.counts()).containsOnlyKeys(ApplicationStatus.values())
				.containsEntry(ApplicationStatus.SAVED, 2L).containsEntry(ApplicationStatus.APPLIED, 1L)
				.containsEntry(ApplicationStatus.OFFER, 0L);
	}

	@Test
	void countsEveryJobWithoutSearch() {
		long before = jobService.countByStatus(null).total();
		job("Dev", null);

		assertThat(jobService.countByStatus(" ").total()).isEqualTo(before + 1);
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
		assertThat(ids(jobService.search(new JobSearchRequest("zqxwv", null, "archivedAt,desc", 0, 10, true))))
				.containsExactly(archivedLast.getId(), archivedFirst.getId());
		assertThat(ids(jobService.search(new JobSearchRequest("zqxwv", null, "archivedAt,asc", 0, 10, true))))
				.containsExactly(archivedFirst.getId(), archivedLast.getId());

		JobStatusCountsResponse counts = jobService.countByStatus("zqxwv");
		assertThat(counts.total()).isEqualTo(1);
		assertThat(counts.archived()).isEqualTo(2);
		assertThat(counts.counts()).containsEntry(ApplicationStatus.REJECTED, 0L);
	}

	private PageResponse<JobSummaryResponse> search(String search, ApplicationStatus status, String sort, int page,
			int size) {
		return jobService.search(new JobSearchRequest(search, status, sort, page, size, null));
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
