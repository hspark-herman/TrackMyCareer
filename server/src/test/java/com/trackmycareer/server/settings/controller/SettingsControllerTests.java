package com.trackmycareer.server.settings.controller;

import java.time.ZoneId;

import com.trackmycareer.server.interview.domain.Reminders;
import com.trackmycareer.server.job.domain.SalaryCurrency;
import com.trackmycareer.server.settings.domain.StartPage;
import com.trackmycareer.server.settings.domain.WeekStart;
import com.trackmycareer.server.settings.dto.SettingsRequest;
import com.trackmycareer.server.settings.dto.SettingsResponse;
import com.trackmycareer.server.settings.service.SettingsService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verifyNoInteractions;

@WebMvcTest(SettingsController.class)
class SettingsControllerTests {

	private static final SettingsResponse RESPONSE = new SettingsResponse(StartPage.JOBS, WeekStart.MONDAY,
			ZoneId.of("Europe/London"), "backend_v3", SalaryCurrency.USD, 45, new Reminders(true, false, true), false);

	private static final String JSON = """
			{"startPage":"JOBS","weekStart":"MONDAY","timeZone":"Europe/London","resumeVersion":"backend_v3",
			"salaryCurrency":"USD","interviewMinutes":45,
			"reminders":{"before24h":true,"before1h":false,"before10m":true},"remindDeadline":false}""";

	@Autowired
	private MockMvcTester mvc;

	@MockitoBean
	private SettingsService settingsService;

	@Test
	void getsSettings() {
		given(settingsService.get()).willReturn(RESPONSE);

		assertThat(mvc.get().uri("/api/settings")).hasStatusOk().bodyJson().isStrictlyEqualTo(JSON);
	}

	@Test
	void replacesSettings() {
		given(settingsService.update(new SettingsRequest(StartPage.JOBS, WeekStart.MONDAY, ZoneId.of("Europe/London"),
				"backend_v3", SalaryCurrency.USD, 45, new Reminders(true, false, true), false))).willReturn(RESPONSE);

		assertThat(put(JSON.replace("backend_v3", " backend_v3 "))).hasStatusOk().bodyJson().isStrictlyEqualTo(JSON);
	}

	@ParameterizedTest
	@CsvSource(delimiter = '|', textBlock = """
			startPage        | "JOBS"          | null
			startPage        | "JOBS"          | "NOTES"
			weekStart        | "MONDAY"        | null
			timeZone         | "Europe/London" | null
			timeZone         | "Europe/London" | "Mars/Base"
			salaryCurrency   | "USD"           | null
			interviewMinutes | :45             | :null
			interviewMinutes | :45             | :0
			interviewMinutes | :45             | :1441
			reminders        | {"before24h":true,"before1h":false,"before10m":true} | null
			remindDeadline   | :false}         | :null}
			""")
	void rejectsInvalidValue(String field, String value, String invalid) {
		MvcTestResult result = put(JSON.replace(value, invalid));

		assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
		assertThat(result).bodyJson().extractingPath("$.errors." + field).asString().isNotBlank();
		verifyNoInteractions(settingsService);
	}

	@Test
	void limitsTheResumeVersion() {
		assertThat(put(JSON.replace("backend_v3", "a".repeat(256)))).hasStatus(HttpStatus.BAD_REQUEST).bodyJson()
				.extractingPath("$.errors.resumeVersion").isEqualTo("이력서 버전은 255자까지 입력할 수 있습니다.");
	}

	private MvcTestResult put(String json) {
		return mvc.put().uri("/api/settings").contentType(MediaType.APPLICATION_JSON).content(json).exchange();
	}
}
