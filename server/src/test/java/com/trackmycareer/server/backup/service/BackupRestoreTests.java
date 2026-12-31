package com.trackmycareer.server.backup.service;

import java.io.IOException;
import java.sql.Connection;
import java.sql.Statement;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;
import java.util.function.UnaryOperator;
import java.util.stream.Stream;

import javax.sql.DataSource;

import com.trackmycareer.server.backup.dto.BackupFile;
import com.trackmycareer.server.backup.dto.BackupSummaryResponse;
import com.trackmycareer.server.backup.repository.BackupRepository;
import com.trackmycareer.server.common.BadRequestException;
import com.trackmycareer.server.common.ConflictException;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ClassPathResource;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;
import static org.junit.jupiter.api.Assumptions.assumeTrue;
import static org.junit.jupiter.params.provider.Arguments.argumentSet;

/**
 * Restoring replaces every row, so these tests run in a schema of their own and never touch the tables in public.
 */
@SpringBootTest(properties = {
		"spring.datasource.hikari.schema=" + BackupRestoreTests.SCHEMA,
		"spring.flyway.default-schema=" + BackupRestoreTests.SCHEMA,
		"spring.jpa.properties.hibernate.default_schema=" + BackupRestoreTests.SCHEMA })
class BackupRestoreTests {

	static final String SCHEMA = "tmc_backup_test";

	private static final String STAGE = SCHEMA + "_restore";

	@Autowired
	private BackupService backupService;

	@Autowired
	private RestoreService restoreService;

	@Autowired
	private DataDeletionService dataDeletionService;

	@Autowired
	private BackupRepository backupRepository;

	@Autowired
	private JdbcClient jdbc;

	@Autowired
	private DataSource dataSource;

	@Autowired
	private JsonMapper jsonMapper;

	@BeforeEach
	void fillTables() {
		assumeTrue(SCHEMA.equals(currentSchema()), "These tests must not run in another schema");
		jdbc.sql("DELETE FROM jobs").update();
		jdbc.sql("DELETE FROM company").update();
		jdbc.sql("DELETE FROM drafts").update();
		jdbc.sql("DELETE FROM settings").update();
		jdbc.sql("INSERT INTO settings (id, start_page, resume_version) VALUES (1, 'JOBS', 'backend_v3')").update();
		jdbc.sql("""
				INSERT INTO company (id, company_name, industry, about)
				VALUES (2, '도담페이', '핀테크', E'"결제"\\n한 줄 더'), (40, '공고 없는 회사', NULL, NULL)""").update();
		jdbc.sql("""
				INSERT INTO jobs (id, company_id, job_title, applied_status, applied_date, deadline, created_at, archived_at)
				VALUES (3, 2, '백엔드 개발자', 'APPLIED', '2026-12-01', NULL, '2026-11-30 21:10:00.123456+09', NULL),
					(50, 2, '보관한 공고', 'SAVED', NULL, '2026-12-31', '2026-11-01 00:00+09', '2026-12-24 08:00+09')""")
				.update();
		jdbc.sql("INSERT INTO interviews (id, job_id, interview_at, title) VALUES (60, 3, '2027-01-05 14:00', '기술 면접')")
				.update();
		jdbc.sql("INSERT INTO interviewers (id, interview_id, name) VALUES (80, 60, '김서연')").update();
		jdbc.sql("INSERT INTO notes (id, job_id, note) VALUES (70, 3, '메모'), (71, 50, '😀')").update();
		jdbc.sql("""
				INSERT INTO drafts (id, kind, content)
				VALUES (90, 'JOB', '{"jobTitle": "따옴표 \\"와\\" 줄\\n바꿈", "interviewers": [{"name": "김"}], "rejectJob": false}')""")
				.update();
	}

	@AfterAll
	static void dropSchemas(@Autowired JdbcClient jdbc) {
		jdbc.sql("DROP SCHEMA IF EXISTS " + STAGE + " CASCADE").update();
		jdbc.sql("DROP SCHEMA IF EXISTS " + SCHEMA + " CASCADE").update();
	}

	@Test
	void coversEveryTable() {
		assertThat(BackupRepository.TABLES).as("Add new tables to the backup, without secrets such as API keys")
				.containsExactlyInAnyOrderElementsOf(backupRepository.findTables(SCHEMA));
	}

	@Test
	void countsArchivedJobsInTheSummary() {
		assertThat(backupService.getSummary()).isEqualTo(new BackupSummaryResponse(2, 2, 1, 2));
	}

	@Test
	void backsUpEveryRow() {
		BackupFile backup = backupService.createBackup();

		assertThat(backup.format()).isEqualTo("track-my-career-backup");
		assertThat(backup.schemaVersion()).isEqualTo(latestVersion());
		assertThat(backup.tables().get("jobs")).extracting((row) -> row.get("job_title"))
				.containsExactly("백엔드 개발자", "보관한 공고");
		assertThat(backup.tables().get("company").getFirst()).containsEntry("about", "\"결제\"\n한 줄 더");
	}

	@Test
	void restoresWhatWasBackedUp() {
		BackupFile backup = throughJson(backupService.createBackup());
		jdbc.sql("DELETE FROM jobs WHERE id = 3").update();
		jdbc.sql("UPDATE company SET company_name = '바뀐 이름' WHERE id = 2").update();
		jdbc.sql("INSERT INTO company (company_name) VALUES ('나중에 추가한 회사')").update();

		restoreService.restore(backup);

		assertThat(throughJson(backupService.createBackup()).tables()).isEqualTo(backup.tables());
		assertThat(stageExists()).isFalse();
	}

	@Test
	void givesNewRowsAnUnusedIdAfterRestoring() {
		restoreService.restore(backupService.createBackup());

		long id = jdbc.sql("INSERT INTO company (company_name) VALUES ('새 회사') RETURNING id").query(Long.class)
				.single();

		assertThat(id).isGreaterThan(40);
	}

	@Test
	void restoresAnEmptyBackup() {
		BackupFile backup = change((tables) -> tables.replaceAll((table, rows) -> List.of()));

		restoreService.restore(backup);

		assertThat(backupService.getSummary()).isEqualTo(new BackupSummaryResponse(0, 0, 0, 0));
	}

	@Test
	void upgradesABackupFromAnOlderVersion() throws IOException {
		BackupFile backup = jsonMapper.readValue(new ClassPathResource("backup/v1.json").getInputStream(),
				BackupFile.class);

		restoreService.restore(backup);

		assertThat(backupService.getSummary()).isEqualTo(new BackupSummaryResponse(1, 1, 1, 1));
		assertThat(jdbc.sql("SELECT interview_at::text FROM interviews WHERE id = 5").query(String.class).single())
				.isEqualTo("2026-12-20 09:00:00");
		assertThat(jdbc.sql("SELECT created_at = '2026-11-30 21:10:00.123456+09' FROM jobs WHERE id = 7")
				.query(Boolean.class).single()).isTrue();
	}

	@Test
	void upgradesTheJobAndCompanyFieldsOfVersionTwo() throws IOException {
		restoreService.restore(
				jsonMapper.readValue(new ClassPathResource("backup/v2.json").getInputStream(), BackupFile.class));

		Map<String, List<Map<String, Object>>> tables = backupService.createBackup().tables();
		assertThat(tables.get("jobs").getFirst()).containsEntry("deadline", "2026-12-10T23:59:00")
				.containsEntry("salary_range", "5,500만 원 이상").containsEntry("salary_min", null)
				.containsEntry("first_response_date", null);
		assertThat(tables.get("jobs").getLast()).containsEntry("deadline", null);
		// A company is as old as its oldest job, or as this change when it has none.
		assertThat(jdbc.sql("SELECT created_at = '2026-10-01 10:00+09' FROM company WHERE id = 3").query(Boolean.class)
				.single()).isTrue();
		assertThat(jdbc.sql("SELECT created_at > now() - interval '1 hour' FROM company WHERE id = 4")
				.query(Boolean.class).single()).isTrue();
	}

	@Test
	void upgradesTheInterviewsOfVersionThree() throws IOException {
		restoreService.restore(
				jsonMapper.readValue(new ClassPathResource("backup/v3.json").getInputStream(), BackupFile.class));

		Map<String, List<Map<String, Object>>> tables = backupService.createBackup().tables();
		assertThat(tables.get("interviewers")).isEmpty();
		assertThat(tables.get("interviews")).extracting((row) -> row.get("title")).containsExactly("전화 면접", "면접", "면접");
		assertThat(tables.get("interviews")).allSatisfy((row) -> assertThat(row).containsEntry("type", null)
				.containsEntry("format", null).containsEntry("duration_minutes", 60)
				.containsEntry("time_zone", "Asia/Seoul").containsEntry("result", null).doesNotContainKey("summary"));
		// What was written about an interview is a review once it is over, and preparation before.
		assertThat(tables.get("interviews").get(0)).containsEntry("review", "30분 통화").containsEntry("prep_note", null);
		assertThat(tables.get("interviews").get(1)).containsEntry("review", null).containsEntry("prep_note", "복습할 것");
	}

	@Test
	void datesOldNotesAndInterviewsOfVersionFour() throws IOException {
		restoreService.restore(
				jsonMapper.readValue(new ClassPathResource("backup/v4.json").getInputStream(), BackupFile.class));

		assertThat(jdbc.sql("SELECT updated_at = created_at FROM notes WHERE id = 9").query(Boolean.class).single())
				.isTrue();
		// Version 4 dated the interviews from before it to the day of that change, which is no activity.
		assertThat(jdbc.sql("SELECT updated_at = '2026-12-01 09:00+09' FROM interviews WHERE id = 5")
				.query(Boolean.class).single()).isTrue();
		assertThat(jdbc.sql("SELECT updated_at = '2026-12-31 15:00+09' FROM interviews WHERE id = 6")
				.query(Boolean.class).single()).isTrue();
	}

	@Test
	void removesDraftsWhenTheBackupIsOlderThanThem() throws IOException {
		restoreService.restore(
				jsonMapper.readValue(new ClassPathResource("backup/v4.json").getInputStream(), BackupFile.class));

		assertThat(jdbc.sql("SELECT count(*) FROM drafts").query(Long.class).single()).isZero();
	}

	@Test
	void restoresSettings() {
		BackupFile backup = throughJson(backupService.createBackup());
		jdbc.sql("UPDATE settings SET start_page = 'INTERVIEWS', resume_version = NULL").update();

		restoreService.restore(backup);

		assertThat(startPages()).containsExactly("JOBS");
	}

	@Test
	void restoresThatNoSettingWasChanged() {
		BackupFile backup = change((tables) -> tables.put("settings", List.of()));

		restoreService.restore(backup);

		assertThat(startPages()).isEmpty();
	}

	@Test
	void keepsTheSettingsWhenTheBackupIsOlderThanThem() throws IOException {
		restoreService.restore(
				jsonMapper.readValue(new ClassPathResource("backup/v4.json").getInputStream(), BackupFile.class));

		assertThat(startPages()).containsExactly("JOBS");
	}

	@Test
	void deletesEverythingExceptTheSettings() {
		BackupFile backup = throughJson(backupService.createBackup());

		dataDeletionService.deleteAll(" 모두 삭제 ");

		assertThat(backupService.createBackup().tables()).allSatisfy(
				(table, rows) -> assertThat(rows).as(table).hasSize(table.equals("settings") ? 1 : 0));
		restoreService.restore(backup);
		assertThat(throughJson(backupService.createBackup()).tables()).isEqualTo(backup.tables());
	}

	@ParameterizedTest
	@NullSource
	@ValueSource(strings = { "", "삭제", "모두삭제" })
	void deletesNothingWithoutTheConfirmation(String confirmation) {
		assertThatExceptionOfType(BadRequestException.class)
				.isThrownBy(() -> dataDeletionService.deleteAll(confirmation)).withMessageContaining("모두 삭제");

		assertThat(backupService.getSummary()).isEqualTo(new BackupSummaryResponse(2, 2, 1, 2));
	}

	/** Reminders came with V8. Interviews that were planned without them must not start to remind. */
	@Test
	void turnsRemindersOffInABackupThatIsOlderThanThem() {
		BackupFile current = change((tables) -> {
			tables.get("interviews").forEach(BackupRestoreTests::removeReminders);
			tables.get("settings").forEach(BackupRestoreTests::removeReminders);
		});

		restoreService.restore(new BackupFile(current.format(), current.formatVersion(), "7", current.createdAt(),
				current.tables()));

		assertThat(jdbc.sql("SELECT count(*) FROM interviews WHERE remind_24h OR remind_1h OR remind_10m")
				.query(Long.class).single()).isZero();
		assertThat(jdbc.sql("SELECT remind_24h AND remind_1h AND NOT remind_10m AND remind_deadline FROM settings")
				.query(Boolean.class).single()).isTrue();
	}

	private static void removeReminders(Map<String, Object> row) {
		row.keySet().removeIf((column) -> column.startsWith("remind_"));
	}

	private List<String> startPages() {
		return jdbc.sql("SELECT start_page FROM settings").query(String.class).list();
	}

	@Test
	void restoresTheContentOfADraftAsJson() {
		BackupFile backup = throughJson(backupService.createBackup());
		jdbc.sql("DELETE FROM drafts").update();

		restoreService.restore(backup);

		assertThat(jdbc.sql("SELECT content ->> 'jobTitle' FROM drafts WHERE id = 90").query(String.class).single())
				.isEqualTo("따옴표 \"와\" 줄\n바꿈");
	}

	@Test
	void clearsWhatAnInterruptedRestoreLeftBehind() {
		jdbc.sql("CREATE SCHEMA " + STAGE).update();
		jdbc.sql("CREATE TABLE " + STAGE + ".company (id BIGINT)").update();

		restoreService.restore(backupService.createBackup());

		assertThat(stageExists()).isFalse();
	}

	@ParameterizedTest
	@MethodSource("unusableBackups")
	void refusesAnUnusableBackupAndKeepsTheData(UnaryOperator<BackupFile> damage, String reason) {
		BackupFile before = throughJson(backupService.createBackup());

		assertThatExceptionOfType(BadRequestException.class)
				.isThrownBy(() -> restoreService.restore(damage.apply(before))).withMessageContaining(reason);

		assertThat(throughJson(backupService.createBackup()).tables()).isEqualTo(before.tables());
		assertThat(stageExists()).isFalse();
	}

	static Stream<Arguments> unusableBackups() {
		String damaged = "백업 파일이 아니거나 파일이 손상되었습니다";
		String newer = "더 새로운 버전";
		return Stream.of(
				unusable("other format", (f) -> file("other", 1, f.schemaVersion(), f.tables()), damaged),
				unusable("no format version", (f) -> file(f.format(), null, f.schemaVersion(), f.tables()), damaged),
				unusable("newer format", (f) -> file(f.format(), 2, f.schemaVersion(), f.tables()), newer),
				unusable("no schema version", (f) -> file(f.format(), 1, null, f.tables()), damaged),
				unusable("odd schema version", (f) -> file(f.format(), 1, "latest", f.tables()), damaged),
				unusable("unknown schema version", (f) -> file(f.format(), 1, "1.5", f.tables()), damaged),
				unusable("newer schema", (f) -> file(f.format(), 1, "9999", f.tables()), newer),
				unusable("no tables", (f) -> file(f.format(), 1, f.schemaVersion(), null), damaged),
				damagedTables("missing table", (tables) -> tables.remove("notes")),
				damagedTables("unknown table", (tables) -> tables.put("users", List.of())),
				damagedTables("table without rows", (tables) -> tables.put("notes", null)),
				damagedTables("null row", (tables) -> tables.get("notes").set(0, null)),
				damagedTables("missing column", (tables) -> tables.get("jobs").getFirst().remove("deadline")),
				damagedTables("unknown column", (tables) -> tables.get("jobs").getFirst().put("color", "red")),
				damagedTables("row of a missing job", (tables) -> tables.get("notes").getFirst().put("job_id", 999)),
				damagedTables("unreadable date", (tables) -> tables.get("jobs").getFirst().put("deadline", "내일")),
				damagedTables("unknown status", (tables) -> tables.get("jobs").getFirst().put("applied_status", "X")),
				damagedTables("second row of settings", (tables) -> tables.get("settings").getFirst().put("id", 2)),
				damagedTables("duplicate id", (tables) -> tables.get("notes").getFirst().put("id", 71)));
	}

	@Test
	void keepsTheDataWhenReplacingItFails() {
		BackupFile backup = change((tables) -> tables.get("notes").getLast().put("note", "막힘"));
		BackupFile before = throughJson(backupService.createBackup());
		jdbc.sql("ALTER TABLE notes ADD CONSTRAINT ck_test CHECK (note <> '막힘')").update();
		try {
			assertThatExceptionOfType(DataIntegrityViolationException.class)
					.isThrownBy(() -> restoreService.restore(backup));
		}
		finally {
			jdbc.sql("ALTER TABLE notes DROP CONSTRAINT ck_test").update();
		}

		assertThat(throughJson(backupService.createBackup()).tables()).isEqualTo(before.tables());
		assertThat(stageExists()).isFalse();
	}

	@Test
	void refusesWhenTheDatabaseIsNewerThanTheApp() {
		BackupFile backup = backupService.createBackup();
		jdbc.sql("""
				INSERT INTO flyway_schema_history (installed_rank, version, description, type, script, installed_by,
					execution_time, success)
				VALUES (9999, '9999', 'future', 'SQL', 'V9999__future.sql', 'test', 0, true)""").update();
		try {
			assertThatExceptionOfType(ConflictException.class).isThrownBy(() -> restoreService.restore(backup))
					.withMessageContaining("데이터베이스가 이 앱보다 새로운 버전");
		}
		finally {
			jdbc.sql("DELETE FROM flyway_schema_history WHERE installed_rank = 9999").update();
		}
	}

	@Test
	void refusesASecondRestoreWhileOneIsRunning() throws Exception {
		BackupFile backup = backupService.createBackup();
		CompletableFuture<Void> first;
		try (Connection connection = dataSource.getConnection(); Statement statement = connection.createStatement()) {
			connection.setAutoCommit(false);
			statement.execute("LOCK TABLE notes IN ROW EXCLUSIVE MODE");
			first = CompletableFuture.runAsync(() -> restoreService.restore(backup));
			waitUntilBlocked();

			assertThatExceptionOfType(ConflictException.class).isThrownBy(() -> restoreService.restore(backup))
					.withMessageContaining("이미 복원하고 있습니다");
			connection.rollback();
		}
		first.get(20, TimeUnit.SECONDS);
	}

	private void waitUntilBlocked() throws InterruptedException {
		Instant end = Instant.now().plus(Duration.ofSeconds(20));
		while (jdbc.sql("SELECT count(*) FROM pg_locks WHERE NOT granted AND relation = 'notes'::regclass")
				.query(Long.class).single() == 0) {
			assertThat(Instant.now()).isBefore(end);
			Thread.sleep(50);
		}
	}

	private static Arguments unusable(String name, UnaryOperator<BackupFile> damage, String reason) {
		return argumentSet(name, damage, reason);
	}

	private static Arguments damagedTables(String name,
			Consumer<Map<String, List<Map<String, Object>>>> damage) {
		return unusable(name, (backup) -> withTables(backup, damage), "백업 파일이 아니거나 파일이 손상되었습니다");
	}

	private BackupFile change(Consumer<Map<String, List<Map<String, Object>>>> change) {
		return withTables(backupService.createBackup(), change);
	}

	private static BackupFile withTables(BackupFile backup, Consumer<Map<String, List<Map<String, Object>>>> change) {
		Map<String, List<Map<String, Object>>> copy = new LinkedHashMap<>();
		backup.tables().forEach((table, rows) -> {
			List<Map<String, Object>> copiedRows = new ArrayList<>();
			rows.forEach((row) -> copiedRows.add(new LinkedHashMap<>(row)));
			copy.put(table, copiedRows);
		});
		change.accept(copy);
		return file(backup.format(), backup.formatVersion(), backup.schemaVersion(), copy);
	}

	private static BackupFile file(String format, Integer formatVersion, String schemaVersion,
			Map<String, List<Map<String, Object>>> tables) {
		return new BackupFile(format, formatVersion, schemaVersion, Instant.EPOCH, tables);
	}

	private BackupFile throughJson(BackupFile backup) {
		return jsonMapper.readValue(jsonMapper.writeValueAsString(backup), BackupFile.class);
	}

	private String currentSchema() {
		return jdbc.sql("SELECT current_schema()").query(String.class).single();
	}

	private String latestVersion() {
		return jdbc.sql("SELECT max(version::int)::text FROM flyway_schema_history").query(String.class).single();
	}

	private boolean stageExists() {
		return jdbc.sql("SELECT to_regnamespace(?) IS NOT NULL").param(STAGE).query(Boolean.class).single();
	}
}
