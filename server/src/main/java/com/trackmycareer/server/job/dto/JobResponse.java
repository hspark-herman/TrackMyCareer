package com.trackmycareer.server.job.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;

import com.trackmycareer.server.company.dto.CompanyResponse;
import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.domain.SalaryCurrency;
import com.trackmycareer.server.job.domain.WorkType;

public record JobResponse(
		Long id,
		CompanyResponse company,
		String jobTitle,
		String team,
		String jobDescription,
		String jobUrl,
		ApplicationStatus appliedStatus,
		LocalDate appliedDate,
		LocalDate firstResponseDate,
		LocalDateTime deadline,
		String coverLetter,
		String resumeVersion,
		String source,
		String location,
		WorkType workType,
		SalaryCurrency salaryCurrency,
		Long salaryMin,
		Long salaryMax,
		String salaryRange,
		boolean expired,
		Instant archivedAt,
		Instant createdAt,
		Instant updatedAt) {
}
