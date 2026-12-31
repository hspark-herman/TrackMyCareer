package com.trackmycareer.server.settings.dto;

import java.time.ZoneId;

import com.trackmycareer.server.interview.domain.Reminders;
import com.trackmycareer.server.job.domain.SalaryCurrency;
import com.trackmycareer.server.settings.domain.StartPage;
import com.trackmycareer.server.settings.domain.WeekStart;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Replaces every setting.
 */
public record SettingsRequest(
		@NotNull(message = "시작 화면을 선택해 주세요.") StartPage startPage,
		@NotNull(message = "한 주의 시작을 선택해 주세요.") WeekStart weekStart,
		@NotNull(message = "시간대를 선택해 주세요.") ZoneId timeZone,
		@Size(max = 255, message = "이력서 버전은 255자까지 입력할 수 있습니다.") String resumeVersion,
		@NotNull(message = "연봉 통화를 선택해 주세요.") SalaryCurrency salaryCurrency,
		@NotNull(message = "면접 소요 시간을 선택해 주세요.")
		@Min(value = 1, message = "소요 시간은 1분 이상이어야 합니다.")
		@Max(value = MAX_MINUTES, message = "소요 시간은 24시간을 넘을 수 없습니다.")
		Integer interviewMinutes,
		@NotNull(message = "면접 미리 알림을 선택해 주세요.") Reminders reminders,
		@NotNull(message = "공고 마감 알림을 켤지 선택해 주세요.") Boolean remindDeadline) {

	private static final int MAX_MINUTES = 24 * 60;

	public SettingsRequest {
		resumeVersion = (resumeVersion != null && !resumeVersion.isBlank()) ? resumeVersion.strip() : null;
	}
}
