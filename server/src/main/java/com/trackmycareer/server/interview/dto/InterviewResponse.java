package com.trackmycareer.server.interview.dto;

import java.time.LocalDateTime;

public record InterviewResponse(Long id, Long jobId, LocalDateTime interviewAt, String type, String summary) {
}
