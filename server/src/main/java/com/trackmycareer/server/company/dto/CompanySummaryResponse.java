package com.trackmycareer.server.company.dto;

/**
 * @param jobCount includes archived jobs
 */
public record CompanySummaryResponse(Long id, String companyName, String industry, String about, long jobCount) {
}
