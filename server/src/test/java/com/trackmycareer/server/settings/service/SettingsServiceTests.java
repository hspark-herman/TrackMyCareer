package com.trackmycareer.server.settings.service;

import java.time.ZoneId;

import com.trackmycareer.server.interview.domain.Reminders;
import com.trackmycareer.server.job.domain.SalaryCurrency;
import com.trackmycareer.server.settings.domain.Settings;
import com.trackmycareer.server.settings.domain.StartPage;
import com.trackmycareer.server.settings.domain.WeekStart;
import com.trackmycareer.server.settings.dto.SettingsRequest;
import com.trackmycareer.server.settings.dto.SettingsResponse;
import com.trackmycareer.server.settings.repository.SettingsRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.context.annotation.Import;

import static org.assertj.core.api.Assertions.assertThat;

/** Runs on PostgreSQL. Every change is rolled back, the removal of real settings included. */
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(SettingsService.class)
class SettingsServiceTests {

	@Autowired
	private SettingsService settingsService;

	@Autowired
	private SettingsRepository settingsRepository;

	@Autowired
	private TestEntityManager entityManager;

	@BeforeEach
	void removeSettings() {
		settingsRepository.deleteAllInBatch();
	}

	@Test
	void hasDefaultsUntilSomethingIsChanged() {
		assertThat(settingsService.get()).isEqualTo(new SettingsResponse(StartPage.DASHBOARD, WeekStart.SUNDAY,
				ZoneId.of("Asia/Seoul"), null, SalaryCurrency.KRW, 60, new Reminders(true, true, false), true));
		assertThat(settingsRepository.count()).isZero();
	}

	@Test
	void keepsOnlyTheLatestChange() {
		settingsService.update(new SettingsRequest(StartPage.JOBS, WeekStart.MONDAY, ZoneId.of("Europe/London"),
				"backend_v3", SalaryCurrency.USD, 45, new Reminders(true, true, true), true));
		reload();
		settingsService.update(new SettingsRequest(StartPage.INTERVIEWS, WeekStart.MONDAY,
				ZoneId.of("Europe/London"), " ", SalaryCurrency.USD, 45, new Reminders(false, false, true), false));
		reload();

		assertThat(settingsService.get()).isEqualTo(new SettingsResponse(StartPage.INTERVIEWS, WeekStart.MONDAY,
				ZoneId.of("Europe/London"), null, SalaryCurrency.USD, 45, new Reminders(false, false, true), false));
		assertThat(settingsRepository.findAll()).hasSize(1).first().extracting(Settings::getId).isEqualTo(1L);
	}

	private void reload() {
		entityManager.flush();
		entityManager.clear();
	}
}
