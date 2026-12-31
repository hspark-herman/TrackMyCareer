package com.trackmycareer.server.backup.repository;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

/**
 * Reads and writes whole tables with SQL instead of JPA, because a backup keeps ids and timestamps exactly, and an old
 * backup has columns that the entities no longer know.
 * <p>
 * Schema, table, and column names cannot be SQL parameters. Pass only names that come from the database or from
 * {@link #TABLES}, never names from a backup file.
 */
@Repository
@RequiredArgsConstructor
public class BackupRepository {

	public static final String SETTINGS = "settings";

	/**
	 * Everything a backup holds, with parent tables first. Secrets such as API keys must stay out of it.
	 */
	public static final List<String> TABLES = List.of("company", "jobs", "interviews", "interviewers", "notes",
			"drafts", SETTINGS);

	private static final String HISTORY_TABLE = "flyway_schema_history";

	private final JdbcClient jdbc;

	private final JsonMapper jsonMapper;

	public String currentSchema() {
		return jdbc.sql("SELECT current_schema()").query(String.class).single();
	}

	public String findSchemaVersion(String schema) {
		return jdbc.sql("""
				SELECT version FROM %s WHERE success AND version IS NOT NULL ORDER BY installed_rank DESC LIMIT 1"""
				.formatted(name(schema, HISTORY_TABLE))).query(String.class).single();
	}

	public List<String> findTables(String schema) {
		return jdbc.sql("""
				SELECT table_name FROM information_schema.tables
				WHERE table_schema = ? AND table_type = 'BASE TABLE' AND table_name <> ?""")
				.params(schema, HISTORY_TABLE).query(String.class).list();
	}

	public List<String> findColumns(String schema, String table) {
		return jdbc.sql("""
				SELECT column_name FROM information_schema.columns
				WHERE table_schema = ? AND table_name = ? ORDER BY ordinal_position""")
				.params(schema, table).query(String.class).list();
	}

	public long count(String schema, String table) {
		return jdbc.sql("SELECT count(*) FROM " + name(schema, table)).query(Long.class).single();
	}

	public List<Map<String, Object>> findRows(String schema, String table) {
		String json = jdbc.sql("SELECT coalesce(json_agg(row_to_json(t) ORDER BY t.id), '[]')::text FROM %s t"
				.formatted(name(schema, table))).query(String.class).single();
		return jsonMapper.readValue(json, new TypeReference<>() {
		});
	}

	public void insertRows(String schema, String table, List<Map<String, Object>> rows) {
		String target = name(schema, table);
		jdbc.sql("INSERT INTO %1$s SELECT * FROM json_populate_recordset(NULL::%1$s, ?::json)".formatted(target))
				.param(jsonMapper.writeValueAsString(rows)).update();
	}

	/**
	 * Replaces all rows of the given tables, which are in the order of {@link #TABLES}, with those of another schema that
	 * has the same tables. Changes from elsewhere wait until the transaction ends, while reading stays possible.
	 */
	public void replaceRows(String schema, String sourceSchema, List<String> tables) {
		deleteRows(schema, tables);
		for (String table : tables) {
			String columns = findColumns(schema, table).stream().map(BackupRepository::quote)
					.collect(Collectors.joining(", "));
			jdbc.sql("INSERT INTO %1$s (%3$s) SELECT %3$s FROM %2$s".formatted(name(schema, table),
					name(sourceSchema, table), columns)).update();
			moveSequencePastIds(schema, table);
		}
	}

	/**
	 * Deletes all rows of the given tables, which are in the order of {@link #TABLES}. Changes from elsewhere wait until
	 * the transaction ends.
	 */
	public void deleteRows(String schema, List<String> tables) {
		jdbc.sql("LOCK TABLE %s IN SHARE ROW EXCLUSIVE MODE".formatted(
				tables.stream().map((table) -> name(schema, table)).collect(Collectors.joining(", ")))).update();
		// Not TRUNCATE: a backup that is being read at the same time would then see empty tables.
		tables.reversed().forEach((table) -> jdbc.sql("DELETE FROM " + name(schema, table)).update());
	}

	// The sequence only moves forward. PostgreSQL does not undo setval, so a lower value would survive a failed restore.
	private void moveSequencePastIds(String schema, String table) {
		jdbc.sql("""
				SELECT setval(sequence, greatest(nextval(sequence), (SELECT coalesce(max(id), 0) + 1 FROM %s)), false)
				FROM (SELECT pg_get_serial_sequence(?, 'id')::regclass AS sequence) s"""
				.formatted(name(schema, table))).param(name(schema, table)).query(Long.class).single();
	}

	public void dropSchema(String schema) {
		jdbc.sql("DROP SCHEMA IF EXISTS %s CASCADE".formatted(quote(schema))).update();
	}

	private static String name(String schema, String table) {
		return quote(schema) + "." + quote(table);
	}

	private static String quote(String identifier) {
		return '"' + identifier.replace("\"", "\"\"") + '"';
	}
}
