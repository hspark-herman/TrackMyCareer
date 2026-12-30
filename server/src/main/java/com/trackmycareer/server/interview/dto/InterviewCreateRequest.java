package com.trackmycareer.server.interview.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record InterviewCreateRequest(
		@NotNull(message = "공고를 선택해 주세요.") Long jobId,
		@NotNull(message = "면접 날짜를 입력해 주세요.") LocalDate date,
		@Size(max = 100, message = "면접 유형은 100자까지 입력할 수 있습니다.") String type) {

	public InterviewCreateRequest {
		type = (type != null && !type.isBlank()) ? type.strip() : null;
	}
}
