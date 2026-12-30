package com.trackmycareer.server.dashboard.service;

import java.util.List;

import com.trackmycareer.server.dashboard.dto.DashboardResponse;
import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.dto.JobSummaryResponse;
import com.trackmycareer.server.job.repository.JobRepository;
import com.trackmycareer.server.job.service.JobService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DashboardService {

	private final JobRepository jobRepository;

	private final JobService jobService;

	public DashboardResponse getDashboard() {
		List<JobSummaryResponse> upcomingDeadlines = jobService.findUpcomingDeadlines();
		// The card uses the size of the list, so the two always agree.
		return new DashboardResponse(jobRepository.count(), jobRepository.countByAppliedDateIsNotNull(),
				jobRepository.countByAppliedStatus(ApplicationStatus.INTERVIEWING),
				jobRepository.countByAppliedStatus(ApplicationStatus.OFFER),
				jobRepository.countByAppliedStatus(ApplicationStatus.REJECTED), upcomingDeadlines.size(),
				upcomingDeadlines);
	}
}
