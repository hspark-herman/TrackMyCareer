package com.trackmycareer.server.backup.dto;

import java.time.Instant;
import java.util.List;
import java.util.Map;

/**
 * The content of a backup file.
 *
 * @param format always {@link #FORMAT}, to tell a backup from any other JSON file
 * @param formatVersion the version of this structure
 * @param schemaVersion the Flyway version of the tables that the rows come from
 * @param tables the rows of each table by column name, with parent tables first
 */
public record BackupFile(String format, Integer formatVersion, String schemaVersion, Instant createdAt,
		Map<String, List<Map<String, Object>>> tables) {

	public static final String FORMAT = "track-my-career-backup";

	public static final int FORMAT_VERSION = 1;
}
