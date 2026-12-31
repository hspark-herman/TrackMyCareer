package com.trackmycareer.server.backup.service;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.trackmycareer.server.backup.dto.BackupFile;
import com.trackmycareer.server.backup.dto.BackupSummaryResponse;
import com.trackmycareer.server.backup.repository.BackupRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class BackupService {

	private final BackupRepository backupRepository;

	/**
	 * Reads every table as it was at one moment, so that the rows belong together even if something changes meanwhile.
	 */
	@Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
	public BackupFile createBackup() {
		String schema = backupRepository.currentSchema();
		Map<String, List<Map<String, Object>>> tables = new LinkedHashMap<>();
		for (String table : BackupRepository.TABLES) {
			tables.put(table, backupRepository.findRows(schema, table));
		}
		return new BackupFile(BackupFile.FORMAT, BackupFile.FORMAT_VERSION, backupRepository.findSchemaVersion(schema),
				Instant.now(), tables);
	}

	public BackupSummaryResponse getSummary() {
		String schema = backupRepository.currentSchema();
		return new BackupSummaryResponse(backupRepository.count(schema, "jobs"),
				backupRepository.count(schema, "company"), backupRepository.count(schema, "interviews"),
				backupRepository.count(schema, "notes"));
	}
}
