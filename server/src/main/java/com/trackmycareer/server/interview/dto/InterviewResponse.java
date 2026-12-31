package com.trackmycareer.server.interview.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import com.trackmycareer.server.interview.domain.InterviewFormat;
import com.trackmycareer.server.interview.domain.InterviewResult;
import com.trackmycareer.server.interview.domain.InterviewType;

/**
 * @param interviewAt local time
 * @param enteredAt the same moment in {@code timeZone}
 * @param result null while waiting for it
 */
public record InterviewResponse(
		Long id,
		Long jobId,
		LocalDateTime interviewAt,
		LocalDateTime enteredAt,
		String timeZone,
		int durationMinutes,
		String title,
		InterviewType type,
		Integer stage,
		Integer stageTotal,
		InterviewFormat format,
		String place,
		String prepNote,
		String review,
		InterviewResult result,
		LocalDate resultDate,
		List<InterviewerDto> interviewers) {
}
