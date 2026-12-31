package com.trackmycareer.server.job.dto;

import java.time.Instant;
import java.time.LocalDate;

import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.domain.WorkType;

public record JobSummaryResponse(
		Long id,
		String jobTitle,
		Long companyId,
		String companyName,
		ApplicationStatus appliedStatus,
		LocalDate appliedDate,
		LocalDate deadline,
		boolean expired,
		String location,
		WorkType workType,
		String source,
		String salaryRange,
		Instant archivedAt) {
}
