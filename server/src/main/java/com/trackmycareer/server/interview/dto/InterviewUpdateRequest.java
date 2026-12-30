package com.trackmycareer.server.interview.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record InterviewUpdateRequest(@NotNull LocalDate date, @Size(max = 100) String type) {

	public InterviewUpdateRequest {
		type = (type != null && !type.isBlank()) ? type.strip() : null;
	}
}
