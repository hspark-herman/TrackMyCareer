package com.trackmycareer.server.dashboard.dto;

import java.util.List;

import com.trackmycareer.server.interview.dto.UpcomingInterviewResponse;
import com.trackmycareer.server.job.dto.JobSummaryResponse;

public record DashboardResponse(
		long totalJobs,
		long totalApplied,
		long interviews,
		long offers,
		long rejected,
		int deadlinesComingSoon,
		List<JobSummaryResponse> upcomingDeadlines,
		List<UpcomingInterviewResponse> upcomingInterviews) {
}
