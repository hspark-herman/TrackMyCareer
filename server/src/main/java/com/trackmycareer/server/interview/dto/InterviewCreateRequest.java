package com.trackmycareer.server.interview.dto;

import java.time.LocalDateTime;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record InterviewCreateRequest(
		@NotNull(message = "공고를 선택해 주세요.") Long jobId,
		@NotNull(message = "면접 일시를 입력해 주세요.") LocalDateTime interviewAt,
		@Size(max = 100, message = "면접 유형은 100자까지 입력할 수 있습니다.") String type,
		String summary) {

	public InterviewCreateRequest {
		type = (type != null && !type.isBlank()) ? type.strip() : null;
		summary = (summary != null && !summary.isBlank()) ? summary.strip() : null;
	}
}
