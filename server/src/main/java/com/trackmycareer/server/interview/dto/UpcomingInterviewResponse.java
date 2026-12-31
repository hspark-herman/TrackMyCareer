package com.trackmycareer.server.interview.dto;

import java.time.LocalDateTime;

import com.trackmycareer.server.interview.domain.Reminders;

/**
 * An interview that has not started yet, with the job it belongs to.
 *
 * @param jobDescriptionStart the first part of the job description on one line, or null when the job has none
 */
public record UpcomingInterviewResponse(
		Long id,
		LocalDateTime interviewAt,
		String title,
		Long jobId,
		String jobTitle,
		String companyName,
		String jobDescriptionStart,
		Reminders reminders) {
}
