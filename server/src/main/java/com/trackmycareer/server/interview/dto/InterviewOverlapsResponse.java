package com.trackmycareer.server.interview.dto;

import java.time.LocalDateTime;
import java.util.List;

/**
 * @param interviewAt the requested time as local time
 * @param overlaps the interviews at the same time, earliest first
 */
public record InterviewOverlapsResponse(LocalDateTime interviewAt, List<Overlap> overlaps) {

	public record Overlap(Long id, String companyName, String title, LocalDateTime interviewAt, int durationMinutes) {
	}
}
