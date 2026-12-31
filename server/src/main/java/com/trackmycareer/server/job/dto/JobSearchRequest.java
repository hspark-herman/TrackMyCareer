package com.trackmycareer.server.job.dto;

import com.trackmycareer.server.job.domain.ApplicationStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;

public record JobSearchRequest(
		String search,
		ApplicationStatus status,
		@Pattern(regexp = "createdAt,desc|deadline,asc|deadline,desc|archivedAt,asc|archivedAt,desc",
				message = "정렬은 createdAt,desc / deadline,asc / deadline,desc / archivedAt,asc / archivedAt,desc 중 하나여야 합니다.")
		String sort,
		@Min(value = 0, message = "페이지 번호는 0 이상이어야 합니다.")
		@Max(value = 1_000_000, message = "페이지 번호가 너무 큽니다.")
		Integer page,
		@Min(value = 1, message = "한 페이지에는 1개에서 100개까지 볼 수 있습니다.")
		@Max(value = 100, message = "한 페이지에는 1개에서 100개까지 볼 수 있습니다.")
		Integer size,
		Boolean archived) {

	public JobSearchRequest {
		search = (search != null && !search.isBlank()) ? search.strip() : null;
		sort = (sort != null && !sort.isBlank()) ? sort : "createdAt,desc";
		page = (page != null) ? page : 0;
		size = (size != null) ? size : 10;
		archived = (archived != null) ? archived : false;
	}
}
