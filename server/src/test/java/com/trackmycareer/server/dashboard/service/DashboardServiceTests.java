package com.trackmycareer.server.dashboard.service;

import java.time.LocalDate;
import java.util.List;

import com.trackmycareer.server.dashboard.dto.DashboardResponse;
import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.dto.JobSummaryResponse;
import com.trackmycareer.server.job.repository.JobRepository;
import com.trackmycareer.server.job.service.JobService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTests {

	@Mock
	private JobRepository jobRepository;

	@Mock
	private JobService jobService;

	@InjectMocks
	private DashboardService dashboardService;

	@Test
	void combinesCountsAndUpcomingDeadlines() {
		List<JobSummaryResponse> upcoming = List.of(job(1L), job(2L));
		given(jobRepository.count()).willReturn(20L);
		given(jobRepository.countByAppliedDateIsNotNull()).willReturn(12L);
		given(jobRepository.countByAppliedStatus(ApplicationStatus.INTERVIEWING)).willReturn(3L);
		given(jobRepository.countByAppliedStatus(ApplicationStatus.OFFER)).willReturn(1L);
		given(jobRepository.countByAppliedStatus(ApplicationStatus.REJECTED)).willReturn(4L);
		given(jobService.findUpcomingDeadlines()).willReturn(upcoming);

		assertThat(dashboardService.getDashboard()).isEqualTo(new DashboardResponse(20, 12, 3, 1, 4, 2, upcoming));
	}

	private static JobSummaryResponse job(Long id) {
		return new JobSummaryResponse(id, "Developer", 9L, "Acme", ApplicationStatus.SAVED, null, LocalDate.now(),
				false, null, null, null);
	}
}
