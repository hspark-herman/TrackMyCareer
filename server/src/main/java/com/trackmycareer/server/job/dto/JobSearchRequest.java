package com.trackmycareer.server.job.dto;

import com.trackmycareer.server.job.domain.ApplicationStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;

public record JobSearchRequest(
		String search,
		ApplicationStatus status,
		@Pattern(regexp = "createdAt,desc|deadline,asc|deadline,desc",
				message = "must be one of: createdAt,desc / deadline,asc / deadline,desc")
		String sort,
		@Min(0) @Max(1_000_000) Integer page,
		@Min(1) @Max(100) Integer size) {

	public JobSearchRequest {
		search = (search != null && !search.isBlank()) ? search.strip() : null;
		sort = (sort != null && !sort.isBlank()) ? sort : "createdAt,desc";
		page = (page != null) ? page : 0;
		size = (size != null) ? size : 10;
	}
}
