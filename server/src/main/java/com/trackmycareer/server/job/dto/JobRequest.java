package com.trackmycareer.server.job.dto;

import java.time.LocalDate;

import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.domain.WorkType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import jakarta.validation.groups.Default;

public record JobRequest(
		@NotNull Long companyId,
		@NotBlank @Size(max = 255) String jobTitle,
		String jobDescription,
		@Pattern(regexp = "(?i)https?://\\S+", message = "must start with http:// or https:// and contain no spaces")
		String jobUrl,
		@NotNull(groups = Update.class) ApplicationStatus appliedStatus,
		LocalDate appliedDate,
		LocalDate deadline,
		String coverLetter,
		@Size(max = 255) String resumeVersion,
		@Size(max = 255) String source,
		@Size(max = 255) String location,
		WorkType workType,
		@Size(max = 255) String salaryRange) {

	public JobRequest {
		jobTitle = (jobTitle != null) ? jobTitle.strip() : null;
		jobUrl = (jobUrl != null && !jobUrl.isBlank()) ? jobUrl.strip() : null;
	}

	/**
	 * Validation group for updates, which replace the whole job and so need a status.
	 */
	public interface Update extends Default {
	}
}
