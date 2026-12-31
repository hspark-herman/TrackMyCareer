package com.trackmycareer.server.job.dto;

import com.trackmycareer.server.job.domain.ApplicationStatus;

public record JobOptionResponse(Long id, String jobTitle, String companyName, ApplicationStatus appliedStatus) {
}
