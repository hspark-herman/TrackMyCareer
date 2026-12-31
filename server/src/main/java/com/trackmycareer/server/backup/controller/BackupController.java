package com.trackmycareer.server.backup.controller;

import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

import com.trackmycareer.server.backup.dto.BackupFile;
import com.trackmycareer.server.backup.dto.BackupSummaryResponse;
import com.trackmycareer.server.backup.service.BackupService;
import com.trackmycareer.server.backup.service.RestoreService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/backup")
@RequiredArgsConstructor
public class BackupController {

	private static final DateTimeFormatter FILE_NAME = DateTimeFormatter
			.ofPattern("'track-my-career-'yyyy-MM-dd-HHmm'.json'").withZone(ZoneId.systemDefault());

	private final BackupService backupService;

	private final RestoreService restoreService;

	@GetMapping
	public ResponseEntity<BackupFile> download() {
		BackupFile backup = backupService.createBackup();
		ContentDisposition disposition = ContentDisposition.attachment()
				.filename(FILE_NAME.format(backup.createdAt())).build();
		return ResponseEntity.ok().header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString()).body(backup);
	}

	@GetMapping("/summary")
	public BackupSummaryResponse getSummary() {
		return backupService.getSummary();
	}

	@PostMapping("/restore")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void restore(@RequestBody BackupFile backup) {
		restoreService.restore(backup);
	}
}
