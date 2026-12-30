package com.trackmycareer.server.company.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CompanyRequest(@NotBlank @Size(max = 255) String companyName, String about) {

	public CompanyRequest {
		companyName = (companyName != null) ? companyName.strip() : null;
	}
}
