package com.trackmycareer.server.company.dto;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Map;

import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.domain.SalaryCurrency;

/**
 * A company with figures about its jobs.
 * @param jobCount the number of jobs, with archived ones
 * @param statusCounts the number of jobs by status, without archived ones. Statuses without any job are left out
 * @param salaryCurrency the currency that most of the jobs with a salary use. The salary covers only those jobs
 * @param nearestDeadline the nearest deadline of a saved job that has not passed
 * @param lastActivityAt the latest change to the company, its jobs, interviews, or notes
 * @param responseCount the number of jobs with a first response
 * @param responseDays the days from applying to the first response, added up over these jobs
 */
public record CompanySummaryResponse(Long id, String companyName, String industry, String about, Instant createdAt,
		long jobCount, Map<ApplicationStatus, Long> statusCounts, SalaryCurrency salaryCurrency, Long salaryMin,
		Long salaryMax, LocalDateTime nearestDeadline, Instant lastActivityAt, long responseCount, long responseDays) {
}
