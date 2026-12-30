package com.trackmycareer.server.job.dto;

import java.util.Map;

import com.trackmycareer.server.job.domain.ApplicationStatus;

public record JobStatusCountsResponse(long total, Map<ApplicationStatus, Long> counts) {
}
