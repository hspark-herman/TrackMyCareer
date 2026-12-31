package com.trackmycareer.server.interview.dto;

import java.time.LocalDateTime;
import java.time.ZoneId;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import org.springframework.format.annotation.DateTimeFormat;

/**
 * @param enteredAt the time in {@code timeZone}
 * @param excludeId the interview being edited, which does not overlap itself
 */
public record InterviewOverlapRequest(
		@NotNull(message = "면접 일시를 입력해 주세요.")
		@DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
		LocalDateTime enteredAt,
		@NotNull(message = "시간대를 선택해 주세요.") ZoneId timeZone,
		@NotNull(message = "소요 시간을 선택해 주세요.")
		@Min(value = 1, message = "소요 시간은 1분 이상이어야 합니다.")
		@Max(value = InterviewRequest.MAX_DURATION, message = "소요 시간은 24시간을 넘을 수 없습니다.")
		Integer durationMinutes,
		Long excludeId) {
}
