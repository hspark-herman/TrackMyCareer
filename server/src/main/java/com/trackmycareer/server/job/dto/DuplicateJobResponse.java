package com.trackmycareer.server.job.dto;

import com.trackmycareer.server.job.domain.ApplicationStatus;

public record DuplicateJobResponse(Long id, String jobTitle, String companyName, ApplicationStatus appliedStatus) {
}
