package com.trackmycareer.server.dashboard.controller;

import java.time.LocalDateTime;
import java.util.List;

import com.trackmycareer.server.dashboard.dto.DashboardResponse;
import com.trackmycareer.server.dashboard.service.DashboardService;
import com.trackmycareer.server.interview.domain.Reminders;
import com.trackmycareer.server.interview.dto.UpcomingInterviewResponse;
import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.dto.JobSummaryResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;

@WebMvcTest(DashboardController.class)
class DashboardControllerTests {

	@Autowired
	private MockMvcTester mvc;

	@MockitoBean
	private DashboardService dashboardService;

	@Test
	void getsDashboard() {
		JobSummaryResponse job = new JobSummaryResponse(7L, "Developer", 2L, "Acme", ApplicationStatus.SAVED, null,
				LocalDateTime.of(2026, 12, 31, 18, 0), false, null, null, "LinkedIn", null, null, null, "50M", null);
		given(dashboardService.getDashboard()).willReturn(new DashboardResponse(20, 12, 3, 1, 4, 1, List.of(job),
				List.of(new UpcomingInterviewResponse(5L, LocalDateTime.of(2026, 12, 31, 14, 0), "phone", 8L, "Engineer",
						"Globex", "Builds APIs", new Reminders(true, false, false)))));

		assertThat(mvc.get().uri("/api/dashboard")).hasStatusOk().bodyJson().isStrictlyEqualTo("""
				{"totalJobs":20,"totalApplied":12,"interviews":3,"offers":1,"rejected":4,"deadlinesComingSoon":1,
				"upcomingDeadlines":[{"id":7,"jobTitle":"Developer","companyId":2,"companyName":"Acme",
				"appliedStatus":"SAVED","appliedDate":null,"deadline":"2026-12-31T18:00:00","expired":false,
				"location":null,"workType":null,"source":"LinkedIn","salaryCurrency":null,"salaryMin":null,"salaryMax":null,
				"salaryRange":"50M","archivedAt":null}],
				"upcomingInterviews":[{"id":5,"interviewAt":"2026-12-31T14:00:00","title":"phone","jobId":8,
				"jobTitle":"Engineer","companyName":"Globex","jobDescriptionStart":"Builds APIs",
				"reminders":{"before24h":true,"before1h":false,"before10m":false}}]}""");
	}
}
