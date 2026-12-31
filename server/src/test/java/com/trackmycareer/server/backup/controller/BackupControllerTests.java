package com.trackmycareer.server.backup.controller;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;

import com.trackmycareer.server.backup.dto.BackupFile;
import com.trackmycareer.server.backup.dto.BackupSummaryResponse;
import com.trackmycareer.server.backup.service.BackupService;
import com.trackmycareer.server.backup.service.RestoreService;
import com.trackmycareer.server.common.BadRequestException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

@WebMvcTest(BackupController.class)
class BackupControllerTests {

	private static final String JSON = """
			{"format":"track-my-career-backup","formatVersion":1,"schemaVersion":"2",
			"createdAt":"2026-12-31T05:20:00Z","tables":{"company":[{"id":1,"company_name":"도담페이"}]}}""";

	private static final BackupFile FILE = new BackupFile("track-my-career-backup", 1, "2",
			Instant.parse("2026-12-31T05:20:00Z"),
			Map.of("company", List.of(Map.of("id", 1, "company_name", "도담페이"))));

	@Autowired
	private MockMvcTester mvc;

	@MockitoBean
	private BackupService backupService;

	@MockitoBean
	private RestoreService restoreService;

	@Test
	void downloadsABackupNamedAfterItsLocalTime() {
		Instant createdAt = LocalDateTime.of(2026, 12, 31, 14, 20).atZone(ZoneId.systemDefault()).toInstant();
		given(backupService.createBackup())
				.willReturn(new BackupFile(FILE.format(), 1, "2", createdAt, FILE.tables()));

		MvcTestResult result = mvc.get().uri("/api/backup").exchange();

		assertThat(result).hasStatusOk().hasContentType(MediaType.APPLICATION_JSON);
		assertThat(result).hasHeader(HttpHeaders.CONTENT_DISPOSITION,
				"attachment; filename=\"track-my-career-2026-12-31-1420.json\"");
		assertThat(result).bodyJson().extractingPath("$.tables.company[0].company_name").isEqualTo("도담페이");
	}

	@Test
	void returnsTheSummary() {
		given(backupService.getSummary()).willReturn(new BackupSummaryResponse(33, 15, 10, 8));

		assertThat(mvc.get().uri("/api/backup/summary")).hasStatusOk().bodyJson()
				.isStrictlyEqualTo("{\"jobs\":33,\"companies\":15,\"interviews\":10,\"notes\":8}");
	}

	@Test
	void restoresAFile() {
		assertThat(mvc.post().uri("/api/backup/restore").contentType(MediaType.APPLICATION_JSON).content(JSON))
				.hasStatus(HttpStatus.NO_CONTENT);

		verify(restoreService).restore(FILE);
	}

	@Test
	void explainsWhyAFileCannotBeRestored() {
		willThrow(new BadRequestException("손상된 파일입니다.")).given(restoreService).restore(any());

		MvcTestResult result = mvc.post().uri("/api/backup/restore").contentType(MediaType.APPLICATION_JSON)
				.content("{}").exchange();

		assertThat(result).hasStatus(HttpStatus.BAD_REQUEST).hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
		assertThat(result).bodyJson().extractingPath("$.detail").isEqualTo("손상된 파일입니다.");
	}

	@Test
	void refusesTextThatIsNotJson() {
		assertThat(mvc.post().uri("/api/backup/restore").contentType(MediaType.APPLICATION_JSON).content("abc"))
				.hasStatus(HttpStatus.BAD_REQUEST);
		verifyNoInteractions(restoreService);
	}
}
