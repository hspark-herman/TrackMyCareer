package com.trackmycareer.server.job.dto;

import java.time.Instant;
import java.time.LocalDate;

import com.trackmycareer.server.company.dto.CompanyResponse;
import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.domain.WorkType;

public record JobResponse(
		Long id,
		CompanyResponse company,
		String jobTitle,
		String jobDescription,
		String jobUrl,
		ApplicationStatus appliedStatus,
		LocalDate appliedDate,
		LocalDate deadline,
		String coverLetter,
		String resumeVersion,
		String source,
		String location,
		WorkType workType,
		String salaryRange,
		boolean expired,
		Instant archivedAt,
		Instant createdAt,
		Instant updatedAt) {
}
