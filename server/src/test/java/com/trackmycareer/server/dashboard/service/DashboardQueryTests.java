package com.trackmycareer.server.dashboard.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;

import com.trackmycareer.server.company.domain.Company;
import com.trackmycareer.server.dashboard.dto.DashboardResponse;
import com.trackmycareer.server.interview.domain.Interview;
import com.trackmycareer.server.interview.dto.UpcomingInterviewResponse;
import com.trackmycareer.server.interview.service.InterviewService;
import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.domain.Job;
import com.trackmycareer.server.job.dto.JobSummaryResponse;
import com.trackmycareer.server.job.service.JobService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.context.annotation.Import;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Runs the dashboard queries on PostgreSQL. Rows are rolled back, and counts are compared with the counts before each
 * test because the tables may already hold real jobs.
 */
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import({ DashboardService.class, JobService.class, InterviewService.class })
class DashboardQueryTests {

	private final LocalDate today = LocalDate.now();

	@Autowired
	private TestEntityManager entityManager;

	@Autowired
	private DashboardService dashboardService;

	private Company company;

	private DashboardResponse before;

	@BeforeEach
	void setUp() {
		company = entityManager.persist(new Company("Dashboard test company 7c1f"));
		before = dashboardService.getDashboard();
	}

	@Test
	void countsAppliedByDateAndTheOtherCardsByStatus() {
		job(ApplicationStatus.APPLIED, today, null);
		job(ApplicationStatus.REJECTED, today, null);
		job(ApplicationStatus.WITHDRAWN, today, null);
		job(ApplicationStatus.APPLIED, null, null);
		job(ApplicationStatus.INTERVIEWING, null, null);
		job(ApplicationStatus.OFFER, today, null);

		DashboardResponse after = dashboardService.getDashboard();

		assertThat(after.totalJobs() - before.totalJobs()).isEqualTo(6);
		assertThat(after.totalApplied() - before.totalApplied()).isEqualTo(4);
		assertThat(after.interviews() - before.interviews()).isEqualTo(1);
		assertThat(after.offers() - before.offers()).isEqualTo(1);
		assertThat(after.rejected() - before.rejected()).isEqualTo(1);
		assertThat(after.deadlinesComingSoon()).isEqualTo(before.deadlinesComingSoon());
	}

	@Test
	void listsSavedJobsDueFromTodayThroughSevenDays() {
		job(ApplicationStatus.SAVED, null, today.minusDays(1));
		Job lastDay = job(ApplicationStatus.SAVED, null, today.plusDays(7));
		Job dueToday = job(ApplicationStatus.SAVED, null, today);
		job(ApplicationStatus.SAVED, null, today.plusDays(8));
		job(ApplicationStatus.SAVED, null, null).setDeadline(today.plusDays(8).atStartOfDay());
		// Due today, but the time has passed.
		job(ApplicationStatus.SAVED, null, null).setDeadline(LocalDateTime.now().minusMinutes(2));
		job(ApplicationStatus.SAVED, null, null);
		job(ApplicationStatus.APPLIED, today, today.plusDays(1));

		DashboardResponse after = dashboardService.getDashboard();

		assertThat(after.upcomingDeadlines()).filteredOn((job) -> job.companyId().equals(company.getId()))
				.extracting(JobSummaryResponse::id).containsExactly(dueToday.getId(), lastDay.getId());
		assertThat(after.deadlinesComingSoon() - before.deadlinesComingSoon()).isEqualTo(2);
		assertThat(after.upcomingDeadlines()).hasSize(after.deadlinesComingSoon());
	}

	@Test
	void archivedJobsCountOnlyAsJobsAndApplications() {
		job(ApplicationStatus.REJECTED, today, null).archive(Instant.now());
		Job saved = job(ApplicationStatus.SAVED, null, today);
		saved.archive(Instant.now());
		entityManager.persist(new Interview(saved, LocalDateTime.now().plusDays(1), "면접"));

		DashboardResponse after = dashboardService.getDashboard();

		assertThat(after.totalJobs() - before.totalJobs()).isEqualTo(2);
		assertThat(after.totalApplied() - before.totalApplied()).isEqualTo(1);
		assertThat(after.rejected()).isEqualTo(before.rejected());
		assertThat(after.deadlinesComingSoon()).isEqualTo(before.deadlinesComingSoon());
		assertThat(after.upcomingInterviews()).hasSameSizeAs(before.upcomingInterviews());
	}

	@Test
	void listsInterviewsThatHaveNotStartedNearestFirst() {
		Job job = job(ApplicationStatus.INTERVIEWING, today, null);
		LocalDateTime now = LocalDateTime.now();
		entityManager.persist(new Interview(job, now.minusMinutes(1), "면접"));
		Interview later = entityManager.persist(new Interview(job, now.plusDays(3), "면접"));
		Interview soon = entityManager.persist(new Interview(job, now.plusMinutes(5), "면접"));

		assertThat(dashboardService.getDashboard().upcomingInterviews())
				.filteredOn((interview) -> interview.jobId().equals(job.getId()))
				.extracting(UpcomingInterviewResponse::id).containsExactly(soon.getId(), later.getId());
	}

	private Job job(ApplicationStatus status, LocalDate appliedDate, LocalDate deadline) {
		Job job = new Job(company, "Developer");
		job.setAppliedStatus(status);
		job.setAppliedDate(appliedDate);
		job.setDeadline((deadline != null) ? deadline.atTime(23, 59) : null);
		return entityManager.persist(job);
	}
}
