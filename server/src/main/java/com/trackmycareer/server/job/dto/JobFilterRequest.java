package com.trackmycareer.server.job.dto;

import com.trackmycareer.server.job.domain.WorkType;

/**
 * What the job list and its status counts have in common. Every condition that is given has to match.
 */
public record JobFilterRequest(
		String search,
		Long companyId,
		String source,
		WorkType workType,
		String location,
		DeadlineFilter deadline) {

	public JobFilterRequest {
		search = (search != null && !search.isBlank()) ? search.strip() : null;
		source = (source != null && !source.isBlank()) ? source : null;
		location = (location != null && !location.isBlank()) ? location.strip() : null;
	}
}
