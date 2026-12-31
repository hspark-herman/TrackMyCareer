package com.trackmycareer.server.settings.dto;

import java.time.ZoneId;

import com.trackmycareer.server.interview.domain.Reminders;
import com.trackmycareer.server.job.domain.SalaryCurrency;
import com.trackmycareer.server.settings.domain.StartPage;
import com.trackmycareer.server.settings.domain.WeekStart;

public record SettingsResponse(StartPage startPage, WeekStart weekStart, ZoneId timeZone, String resumeVersion,
		SalaryCurrency salaryCurrency, int interviewMinutes, Reminders reminders, boolean remindDeadline) {
}
