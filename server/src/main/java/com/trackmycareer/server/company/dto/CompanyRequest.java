package com.trackmycareer.server.company.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CompanyRequest(
		@NotBlank(message = "회사 이름을 입력해 주세요.")
		@Size(max = 255, message = "회사 이름은 255자까지 입력할 수 있습니다.")
		String companyName,
		@Size(max = 255, message = "업종은 255자까지 입력할 수 있습니다.") String industry,
		String about) {

	public CompanyRequest {
		companyName = (companyName != null) ? companyName.strip() : null;
		industry = (industry != null && !industry.isBlank()) ? industry.strip() : null;
	}
}
