package com.trackmycareer.server.interview.dto;

import java.time.LocalDate;

public record InterviewResponse(Long id, Long jobId, LocalDate date, String type) {
}
