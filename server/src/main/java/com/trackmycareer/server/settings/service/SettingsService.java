package com.trackmycareer.server.settings.service;

import com.trackmycareer.server.settings.domain.Settings;
import com.trackmycareer.server.settings.dto.SettingsRequest;
import com.trackmycareer.server.settings.dto.SettingsResponse;
import com.trackmycareer.server.settings.repository.SettingsRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SettingsService {

	private final SettingsRepository settingsRepository;

	public SettingsResponse get() {
		return toResponse(find());
	}

	@Transactional
	public SettingsResponse update(SettingsRequest request) {
		Settings settings = find();
		settings.setStartPage(request.startPage());
		settings.setWeekStart(request.weekStart());
		settings.setTimeZone(request.timeZone());
		settings.setResumeVersion(request.resumeVersion());
		settings.setSalaryCurrency(request.salaryCurrency());
		settings.setInterviewMinutes(request.interviewMinutes());
		settings.setReminders(request.reminders());
		settings.setRemindDeadline(request.remindDeadline());
		return toResponse(settingsRepository.save(settings));
	}

	/**
	 * Returns the defaults until something is changed. Only then is there a row.
	 */
	private Settings find() {
		return settingsRepository.findById(Settings.ID).orElseGet(Settings::new);
	}

	private static SettingsResponse toResponse(Settings settings) {
		return new SettingsResponse(settings.getStartPage(), settings.getWeekStart(), settings.getTimeZone(),
				settings.getResumeVersion(), settings.getSalaryCurrency(), settings.getInterviewMinutes(),
				settings.getReminders(), settings.isRemindDeadline());
	}
}
