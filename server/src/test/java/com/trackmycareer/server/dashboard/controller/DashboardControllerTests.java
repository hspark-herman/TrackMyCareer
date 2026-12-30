package com.trackmycareer.server.dashboard.controller;

import java.time.LocalDate;
import java.util.List;

import com.trackmycareer.server.dashboard.dto.DashboardResponse;
import com.trackmycareer.server.dashboard.service.DashboardService;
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
				LocalDate.of(2026, 12, 31), false, null, null, "LinkedIn");
		given(dashboardService.getDashboard()).willReturn(new DashboardResponse(20, 12, 3, 1, 4, 1, List.of(job)));

		assertThat(mvc.get().uri("/api/dashboard")).hasStatusOk().bodyJson().isStrictlyEqualTo("""
				{"totalJobs":20,"totalApplied":12,"interviews":3,"offers":1,"rejected":4,"deadlinesComingSoon":1,
				"upcomingDeadlines":[{"id":7,"jobTitle":"Developer","companyId":2,"companyName":"Acme",
				"appliedStatus":"SAVED","appliedDate":null,"deadline":"2026-12-31","expired":false,
				"location":null,"workType":null,"source":"LinkedIn"}]}""");
	}
}
