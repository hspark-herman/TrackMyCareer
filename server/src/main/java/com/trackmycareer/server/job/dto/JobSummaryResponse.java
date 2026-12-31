package com.trackmycareer.server.job.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;

import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.domain.SalaryCurrency;
import com.trackmycareer.server.job.domain.WorkType;

public record JobSummaryResponse(
		Long id,
		String jobTitle,
		Long companyId,
		String companyName,
		ApplicationStatus appliedStatus,
		LocalDate appliedDate,
		LocalDateTime deadline,
		boolean expired,
		String location,
		WorkType workType,
		String source,
		SalaryCurrency salaryCurrency,
		Long salaryMin,
		Long salaryMax,
		String salaryRange,
		Instant archivedAt) {
}
