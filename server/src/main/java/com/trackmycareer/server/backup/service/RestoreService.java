package com.trackmycareer.server.backup.service;

import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.locks.ReentrantLock;

import javax.sql.DataSource;

import com.trackmycareer.server.backup.dto.BackupFile;
import com.trackmycareer.server.backup.repository.BackupRepository;
import com.trackmycareer.server.common.BadRequestException;
import com.trackmycareer.server.common.ConflictException;
import lombok.RequiredArgsConstructor;
import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationInfo;
import org.flywaydb.core.api.MigrationVersion;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Replaces all data with the content of a backup, completely or not at all.
 * <p>
 * The rows first go into a temporary schema that has the tables of the version the backup was made with. Flyway then
 * upgrades that schema like the real one, so backups from older versions keep working. The real tables change only in the
 * last step, in one transaction. The class is not {@code @Transactional} because the steps before it commit on their own.
 */
@Service
@RequiredArgsConstructor
public class RestoreService {

	private static final String MIGRATIONS = "classpath:db/migration";

	private static final String SETTINGS = "settings";

	private static final String KEPT = " 지금 있는 데이터는 그대로입니다.";

	private static final String DAMAGED = "백업 파일이 아니거나 파일이 손상되었습니다." + KEPT;

	private static final String NEWER = "이 앱보다 더 새로운 버전에서 만든 백업입니다. 앱을 업데이트한 뒤 다시 시도해 주세요." + KEPT;

	private final BackupRepository backupRepository;

	private final TransactionTemplate transactionTemplate;

	private final DataSource dataSource;

	private final ReentrantLock lock = new ReentrantLock();

	public void restore(BackupFile backup) {
		if (!lock.tryLock()) {
			throw new ConflictException("이미 복원하고 있습니다. 끝난 뒤 다시 시도해 주세요.");
		}
		try {
			restoreThroughStage(backup);
		}
		finally {
			lock.unlock();
		}
	}

	private void restoreThroughStage(BackupFile backup) {
		String schema = backupRepository.currentSchema();
		String stage = schema + "_restore";
		MigrationVersion latest = checkVersions(backup, stage);
		if (!latest.equals(MigrationVersion.fromVersion(backupRepository.findSchemaVersion(schema)))) {
			throw new ConflictException("데이터베이스가 이 앱보다 새로운 버전이어서 복원할 수 없습니다. 앱을 업데이트해 주세요." + KEPT);
		}
		// An earlier restore may have been cut off before it could clean up.
		backupRepository.dropSchema(stage);
		try {
			migrate(stage, MigrationVersion.fromVersion(backup.schemaVersion()));
			fillStage(stage, backup.tables());
			migrate(stage, latest);
			List<String> tables = tablesToReplace(backup);
			transactionTemplate.executeWithoutResult((status) -> backupRepository.replaceRows(schema, stage, tables));
		}
		finally {
			backupRepository.dropSchema(stage);
		}
	}

	/**
	 * A backup from before there were settings says nothing about them, so the current ones stay.
	 */
	private static List<String> tablesToReplace(BackupFile backup) {
		return BackupRepository.TABLES.stream()
				.filter((table) -> !table.equals(SETTINGS) || backup.tables().containsKey(SETTINGS)).toList();
	}

	/**
	 * Returns the latest version this app knows.
	 */
	private MigrationVersion checkVersions(BackupFile backup, String stage) {
		if (!BackupFile.FORMAT.equals(backup.format()) || backup.formatVersion() == null
				|| backup.schemaVersion() == null || !backup.schemaVersion().matches("\\d{1,9}(\\.\\d{1,9})*")
				|| backup.tables() == null) {
			throw new BadRequestException(DAMAGED);
		}
		List<MigrationVersion> known = Arrays.stream(flyway(stage, MigrationVersion.LATEST).info().all())
				.map(MigrationInfo::getVersion).toList();
		MigrationVersion latest = known.getLast();
		MigrationVersion version = MigrationVersion.fromVersion(backup.schemaVersion());
		if (backup.formatVersion() > BackupFile.FORMAT_VERSION || version.compareTo(latest) > 0) {
			throw new BadRequestException(NEWER);
		}
		if (backup.formatVersion() != BackupFile.FORMAT_VERSION || !known.contains(version)) {
			throw new BadRequestException(DAMAGED);
		}
		return latest;
	}

	/**
	 * Accepts only rows that match the tables exactly. A missing table or column would otherwise lose data silently.
	 */
	private void fillStage(String stage, Map<String, List<Map<String, Object>>> tables) {
		if (!tables.keySet().equals(new HashSet<>(backupRepository.findTables(stage)))) {
			throw new BadRequestException(DAMAGED);
		}
		tables.forEach((table, rows) -> {
			Set<String> columns = new HashSet<>(backupRepository.findColumns(stage, table));
			if (rows == null || rows.stream().anyMatch((row) -> row == null || !row.keySet().equals(columns))) {
				throw new BadRequestException(DAMAGED);
			}
		});
		try {
			transactionTemplate.executeWithoutResult((status) -> tables
					.forEach((table, rows) -> backupRepository.insertRows(stage, table, rows)));
		}
		catch (DataIntegrityViolationException ex) {
			throw new BadRequestException(DAMAGED);
		}
	}

	private void migrate(String stage, MigrationVersion target) {
		flyway(stage, target).migrate();
	}

	private Flyway flyway(String stage, MigrationVersion target) {
		return Flyway.configure().dataSource(dataSource).schemas(stage).defaultSchema(stage).locations(MIGRATIONS)
				.target(target).load();
	}
}
