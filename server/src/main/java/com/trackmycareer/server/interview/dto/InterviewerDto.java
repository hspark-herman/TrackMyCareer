package com.trackmycareer.server.interview.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record InterviewerDto(
		@NotBlank(message = "면접관 이름을 입력해 주세요.")
		@Size(max = 255, message = "면접관 이름은 255자까지 입력할 수 있습니다.")
		String name,
		@Size(max = 100, message = "면접관 역할은 100자까지 입력할 수 있습니다.") String role) {

	public InterviewerDto {
		name = (name != null) ? name.strip() : null;
		role = (role != null && !role.isBlank()) ? role.strip() : null;
	}
}
