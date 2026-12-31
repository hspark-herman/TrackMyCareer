package com.trackmycareer.server.interview.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

import com.trackmycareer.server.interview.domain.InterviewFormat;
import com.trackmycareer.server.interview.domain.InterviewResult;
import com.trackmycareer.server.interview.domain.InterviewType;
import com.trackmycareer.server.interview.domain.Reminders;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Creates or replaces an interview.
 *
 * @param enteredAt the time in {@code timeZone}, which is not always local time
 * @param rejectJob also marks the job as rejected, but only together with a failed interview
 */
@StageInOrder
public record InterviewRequest(
		@NotNull(message = "공고를 선택해 주세요.") Long jobId,
		@NotNull(message = "면접 유형을 선택해 주세요.") InterviewType type,
		@NotBlank(message = "제목을 입력해 주세요.")
		@Size(max = 255, message = "제목은 255자까지 입력할 수 있습니다.")
		String title,
		Integer stage,
		Integer stageTotal,
		@NotNull(message = "면접 일시를 입력해 주세요.") LocalDateTime enteredAt,
		@NotNull(message = "시간대를 선택해 주세요.") ZoneId timeZone,
		@NotNull(message = "소요 시간을 선택해 주세요.")
		@Min(value = 1, message = "소요 시간은 1분 이상이어야 합니다.")
		@Max(value = MAX_DURATION, message = "소요 시간은 24시간을 넘을 수 없습니다.")
		Integer durationMinutes,
		@NotNull(message = "진행 방식을 선택해 주세요.") InterviewFormat format,
		String place,
		String prepNote,
		List<@Valid @NotNull(message = "면접관을 확인해 주세요.") InterviewerDto> interviewers,
		InterviewResult result,
		LocalDate resultDate,
		String review,
		Boolean rejectJob,
		Reminders reminders) {

	/** One day. Finding overlaps depends on this limit. */
	public static final int MAX_DURATION = 24 * 60;

	public InterviewRequest {
		title = (title != null) ? title.strip() : null;
		place = (place != null && !place.isBlank()) ? place.strip() : null;
		prepNote = (prepNote != null && !prepNote.isBlank()) ? prepNote.strip() : null;
		review = (review != null && !review.isBlank()) ? review.strip() : null;
		interviewers = (interviewers != null) ? interviewers : List.of();
		rejectJob = Boolean.TRUE.equals(rejectJob);
		reminders = (reminders != null) ? reminders : Reminders.NONE;
	}
}
