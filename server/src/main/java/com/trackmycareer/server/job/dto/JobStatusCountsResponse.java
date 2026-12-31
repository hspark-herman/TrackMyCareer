package com.trackmycareer.server.job.dto;

import java.util.Map;

import com.trackmycareer.server.job.domain.ApplicationStatus;

/**
 * @param archived the number of archived jobs, which are not part of the total or the other counts
 */
public record JobStatusCountsResponse(long total, Map<ApplicationStatus, Long> counts, long archived) {
}
