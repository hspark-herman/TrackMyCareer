package com.trackmycareer.server.interview.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record InterviewCreateRequest(@NotNull Long jobId, @NotNull LocalDate date, @Size(max = 100) String type) {

	public InterviewCreateRequest {
		type = (type != null && !type.isBlank()) ? type.strip() : null;
	}
}
