package com.trackmycareer.server.job.controller;

import java.time.Instant;
import java.time.LocalDate;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import com.trackmycareer.server.common.CsvFile;
import com.trackmycareer.server.common.PageResponse;
import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.company.dto.CompanyResponse;
import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.domain.SalaryCurrency;
import com.trackmycareer.server.job.domain.WorkType;
import com.trackmycareer.server.job.dto.DeadlineFilter;
import com.trackmycareer.server.job.dto.DuplicateJobResponse;
import com.trackmycareer.server.job.dto.JobArchiveRequest;
import com.trackmycareer.server.job.dto.JobOptionResponse;
import com.trackmycareer.server.job.dto.JobRequest;
import com.trackmycareer.server.job.dto.JobResponse;
import com.trackmycareer.server.job.dto.JobFilterRequest;
import com.trackmycareer.server.job.dto.JobSearchRequest;
import com.trackmycareer.server.job.dto.JobStatusCountsResponse;
import com.trackmycareer.server.job.dto.JobStatusRequest;
import com.trackmycareer.server.job.dto.JobSummaryResponse;
import com.trackmycareer.server.job.service.JobService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

@WebMvcTest(JobController.class)
class JobControllerTests {

	private static final JobFilterRequest NO_FILTER = new JobFilterRequest(null, null, null, null, null, null);

	private static final JobFilterRequest FULL_FILTER = new JobFilterRequest("dev", 2L, "LinkedIn", WorkType.HYBRID,
			"성수", DeadlineFilter.WITHIN_7_DAYS);

	private static final String FULL_QUERY = "search=dev&companyId=2&source=LinkedIn&workType=HYBRID&location=성수"
			+ "&deadline=WITHIN_7_DAYS";

	private static final LocalDateTime DEADLINE = LocalDateTime.of(2026, 12, 29, 18, 0);

	@Autowired
	private MockMvcTester mvc;

	@MockitoBean
	private JobService jobService;

	@Test
	void getsJob() {
		given(jobService.findById(1L)).willReturn(response());

		assertThat(mvc.get().uri("/api/jobs/1")).hasStatusOk().bodyJson().isLenientlyEqualTo("""
				{"id":1,"company":{"id":2,"companyName":"Acme","industry":null,"about":null},"jobTitle":"Developer",
				"appliedStatus":"SAVED","deadline":"2026-12-29T18:00:00","expired":true,"archivedAt":null,"createdAt":"2026-12-01T00:00:00Z"}""");
	}

	@Test
	void returnsNotFoundWhenJobIsMissing() {
		given(jobService.findById(9L)).willThrow(new ResourceNotFoundException("Job 9 was not found"));

		assertThat(mvc.get().uri("/api/jobs/9")).hasStatus(HttpStatus.NOT_FOUND);
	}

	@Test
	void listsJobs() {
		given(jobService.search(new JobFilterRequest("dev", null, null, null, null, null),
				new JobSearchRequest(ApplicationStatus.SAVED, "deadline,asc", 1, 20, null)))
				.willReturn(new PageResponse<>(List.of(new JobSummaryResponse(1L, "Developer", 2L, "Acme",
						ApplicationStatus.SAVED, null, DEADLINE, true, null, null, "LinkedIn", SalaryCurrency.KRW, 50_000_000L,
						null, null, null)), 1,
						20, 21, 2));

		assertThat(mvc.get().uri("/api/jobs?search=dev&status=SAVED&sort=deadline,asc&page=1&size=20")).hasStatusOk()
				.bodyJson().isStrictlyEqualTo("""
						{"content":[{"id":1,"jobTitle":"Developer","companyId":2,"companyName":"Acme",
						"appliedStatus":"SAVED","appliedDate":null,"deadline":"2026-12-29T18:00:00","expired":true,
						"location":null,"workType":null,"source":"LinkedIn","salaryCurrency":"KRW","salaryMin":50000000,
						"salaryMax":null,"salaryRange":null,
						"archivedAt":null}],"page":1,"size":20,"totalElements":21,"totalPages":2}""");
	}

	@ParameterizedTest
	@ValueSource(strings = { "/api/jobs", "/api/jobs?search=&status=&sort=&page=&size=&companyId=&source=&workType="
			+ "&location=&deadline=" })
	void usesDefaultsForMissingOrEmptyParameters(String uri) {
		assertThat(mvc.get().uri(uri)).hasStatusOk();
		verify(jobService).search(NO_FILTER, new JobSearchRequest(null, "createdAt,desc", 0, 10, null));
	}

	@ParameterizedTest
	@CsvSource({ "status,NOPE", "sort,jobTitle", "page,-1", "page,x", "page,2147483647", "size,0", "size,101", "archived,x",
			"companyId,x", "workType,NOPE", "deadline,NOPE" })
	void rejectsInvalidListParameter(String name, String value) {
		MvcTestResult result = mvc.get().uri("/api/jobs").param(name, value).exchange();

		assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
		assertThat(result).bodyJson().extractingPath("$.errors." + name).asString().isNotBlank();
		verifyNoInteractions(jobService);
	}

	@Test
	void hidesInternalTypesWhenListParameterCannotBeConverted() {
		assertThat(mvc.get().uri("/api/jobs?status=NOPE")).bodyJson().extractingPath("$.errors.status")
				.isEqualTo("status 값 'NOPE'은(는) 사용할 수 없습니다. 가능한 값: SAVED, APPLIED, INTERVIEWING, OFFER, REJECTED, "
						+ "WITHDRAWN.");
	}

	@Test
	void countsJobsByStatus() {
		given(jobService.countByStatus(FULL_FILTER))
				.willReturn(new JobStatusCountsResponse(3, Map.of(ApplicationStatus.SAVED, 3L), 2));

		assertThat(mvc.get().uri("/api/jobs/status-counts?" + FULL_QUERY)).hasStatusOk().bodyJson()
				.isStrictlyEqualTo("""
						{"total":3,"counts":{"SAVED":3},"archived":2}""");
	}

	@Test
	void countsJobsByStatusWithoutSearch() {
		assertThat(mvc.get().uri("/api/jobs/status-counts")).hasStatusOk();
		verify(jobService).countByStatus(NO_FILTER);
	}

	@Test
	void filtersTheList() {
		assertThat(mvc.get().uri("/api/jobs?" + FULL_QUERY)).hasStatusOk();
		verify(jobService).search(FULL_FILTER, new JobSearchRequest(null, "createdAt,desc", 0, 10, null));
	}

	@Test
	void exportsTheFilteredList() {
		given(jobService.export(FULL_FILTER,
				new JobSearchRequest(ApplicationStatus.SAVED, "deadline,asc", 0, 10, null)))
						.willReturn(new CsvFile(3, "제목"));

		MvcTestResult result = mvc.get()
				.uri("/api/jobs/export?status=SAVED&sort=deadline,asc&" + FULL_QUERY)
				.accept(MediaType.APPLICATION_JSON).exchange();

		assertThat(result).hasStatusOk().hasHeader("X-Row-Count", "3").hasContentType("text/csv;charset=UTF-8");
		assertThat(result).headers().hasHeaderSatisfying("Content-Disposition", (values) -> assertThat(values)
				.singleElement().asString()
				.matches("attachment; filename=\"track-my-career-jobs-\\d{4}-\\d\\d-\\d\\d-\\d{4}\\.csv\""));
		assertThat(result.getResponse().getContentAsByteArray()).isEqualTo("제목".getBytes(StandardCharsets.UTF_8));
	}

	@Test
	void exportsEveryJob() {
		given(jobService.exportAll()).willReturn(new CsvFile(5, "제목"));

		assertThat(mvc.get().uri("/api/jobs/export/all")).hasStatusOk().hasHeader("X-Row-Count", "5");
	}

	@Test
	void listsTheSourcesInUse() {
		given(jobService.findSources()).willReturn(List.of("LinkedIn", "지인 추천"));

		assertThat(mvc.get().uri("/api/jobs/sources")).hasStatusOk().bodyJson().isStrictlyEqualTo("""
				["LinkedIn","지인 추천"]""");
	}

	@Test
	void findsDuplicatesByUrl() {
		given(jobService.findDuplicates("https://example.com/1?a=b"))
				.willReturn(List.of(new DuplicateJobResponse(1L, "Developer", "Acme", ApplicationStatus.SAVED)));

		assertThat(mvc.get().uri("/api/jobs/duplicates").param("url", "https://example.com/1?a=b")).hasStatusOk()
				.bodyJson().isStrictlyEqualTo(
						"[{\"id\":1,\"jobTitle\":\"Developer\",\"companyName\":\"Acme\",\"appliedStatus\":\"SAVED\"}]");
	}

	@Test
	void requiresUrlToFindDuplicates() {
		assertThat(mvc.get().uri("/api/jobs/duplicates")).hasStatus(HttpStatus.BAD_REQUEST);
	}

	@Test
	void createsJobWithoutStatusOrUrl() {
		given(jobService.create(any(JobRequest.class), any())).willReturn(response());

		MvcTestResult result = post("{\"companyId\":2,\"jobTitle\":\"Developer\",\"jobUrl\":\"\"}");

		assertThat(result).hasStatus(HttpStatus.CREATED).hasHeader("Location", "http://localhost/api/jobs/1");
		verify(jobService).create(new JobRequest(2L, "Developer", null, null, null, null, null, null, null, null, null,
				null, null, null, null, null), null);
	}

	@Test
	void passesOnTheDraftThatTheJobComesFrom() {
		given(jobService.create(any(JobRequest.class), eq(7L))).willReturn(response());

		assertThat(mvc.post().uri("/api/jobs?draftId=7").contentType(MediaType.APPLICATION_JSON)
				.content("{\"companyId\":2,\"jobTitle\":\"Developer\"}")).hasStatus(HttpStatus.CREATED)
				.hasHeader("Location", "http://localhost/api/jobs/1");
	}

	@Test
	void returnsNotFoundWhenCompanyIsMissing() {
		given(jobService.create(any(JobRequest.class), any()))
				.willThrow(new ResourceNotFoundException("Company 2 was not found"));

		assertThat(post("{\"companyId\":2,\"jobTitle\":\"Developer\"}")).hasStatus(HttpStatus.NOT_FOUND);
	}

	@ParameterizedTest
	@CsvSource(delimiter = '|', quoteCharacter = '`', textBlock = """
			companyId | {"jobTitle":"Developer"}
			jobTitle  | {"companyId":2,"jobTitle":" "}
			jobUrl    | {"companyId":2,"jobTitle":"Developer","jobUrl":"javascript:alert(1)"}
			salaryMin | {"companyId":2,"jobTitle":"Developer","salaryMin":0}
			salaryMax | {"companyId":2,"jobTitle":"Developer","salaryMax":1000000000001}
			salaryMax | {"companyId":2,"jobTitle":"Developer","salaryMin":60,"salaryMax":50}
			""")
	void rejectsInvalidField(String field, String body) {
		MvcTestResult result = post(body);

		assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
		assertThat(result).bodyJson().extractingPath("$.errors." + field).asString().isNotBlank();
		verifyNoInteractions(jobService);
	}

	@ParameterizedTest
	@ValueSource(strings = { "jobTitle", "resumeVersion", "source", "location", "team" })
	void limitsShortTextTo255Characters(String field) {
		String title = field.equals("jobTitle") ? "" : "\"jobTitle\":\"Developer\",";

		MvcTestResult result = post("{\"companyId\":2," + title + "\"" + field + "\":\"" + "a".repeat(256) + "\"}");

		assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
		assertThat(result).bodyJson().extractingPath("$.errors." + field).asString().isNotBlank();
	}

	@ParameterizedTest
	@ValueSource(strings = { "\"appliedStatus\":\"EXPIRED\"", "\"workType\":\"MOON\"", "\"deadline\":\"2026-12-31\"",
			"\"salaryCurrency\":\"WON\"", "\"salaryMin\":\"many\"" })
	void rejectsUnreadableValue(String property) {
		assertThat(post("{\"companyId\":2,\"jobTitle\":\"Developer\"," + property + "}"))
				.hasStatus(HttpStatus.BAD_REQUEST);
	}

	@Test
	void updatesJob() {
		given(jobService.update(eq(1L), any(JobRequest.class))).willReturn(response());

		assertThat(put("{\"companyId\":2,\"jobTitle\":\"Developer\",\"appliedStatus\":\"SAVED\"}")).hasStatusOk();
	}

	@Test
	void requiresStatusOnUpdate() {
		MvcTestResult result = put("{\"companyId\":2,\"jobTitle\":\"Developer\"}");

		assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
		assertThat(result).bodyJson().extractingPath("$.errors.appliedStatus").asString().isNotBlank();
		verifyNoInteractions(jobService);
	}

	@Test
	void checksOtherFieldsOnUpdate() {
		assertThat(put("{\"companyId\":2,\"appliedStatus\":\"SAVED\"}")).hasStatus(HttpStatus.BAD_REQUEST);
	}

	@Test
	void listsJobsToChooseFrom() {
		given(jobService.findOptions())
				.willReturn(List.of(new JobOptionResponse(1L, "Developer", "Acme", ApplicationStatus.SAVED)));

		assertThat(mvc.get().uri("/api/jobs/options")).hasStatusOk().bodyJson().isStrictlyEqualTo("""
				[{"id":1,"jobTitle":"Developer","companyName":"Acme","appliedStatus":"SAVED"}]""");
	}

	@Test
	void deletesJob() {
		assertThat(mvc.delete().uri("/api/jobs/1")).hasStatus(HttpStatus.NO_CONTENT);
		verify(jobService).delete(1L);
	}

	@Test
	void returnsNotFoundWhenDeletingMissingJob() {
		willThrow(new ResourceNotFoundException("Job 9 was not found")).given(jobService).delete(9L);

		assertThat(mvc.delete().uri("/api/jobs/9")).hasStatus(HttpStatus.NOT_FOUND);
	}

	@Test
	void checksTheSalaryOnUpdate() {
		assertThat(put("""
				{"companyId":2,"jobTitle":"Developer","appliedStatus":"SAVED","salaryMin":60,"salaryMax":50}"""))
				.hasStatus(HttpStatus.BAD_REQUEST).bodyJson().extractingPath("$.errors.salaryMax")
				.isEqualTo("최대 연봉은 최소 연봉보다 크거나 같아야 합니다.");
	}

	@Test
	void listsArchivedJobs() {
		assertThat(mvc.get().uri("/api/jobs?archived=true&sort=archivedAt,desc")).hasStatusOk();
		verify(jobService).search(NO_FILTER, new JobSearchRequest(null, "archivedAt,desc", 0, 10, true));
		assertThat(mvc.get().uri("/api/jobs?archived=true&sort=archivedAt,asc")).hasStatusOk();
	}

	@Test
	void updatesOnlyStatusAndItsDates() {
		given(jobService.updateStatus(1L, new JobStatusRequest(ApplicationStatus.REJECTED,
				LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 30))))
				.willReturn(response());

		assertThat(putStatus("""
				{"appliedStatus":"REJECTED","appliedDate":"2026-12-01","firstResponseDate":"2026-12-30"}""")).hasStatusOk().bodyJson()
				.extractingPath("$.id").isEqualTo(1);
	}

	@Test
	void requiresStatusToUpdateIt() {
		assertThat(putStatus("{}")).hasStatus(HttpStatus.BAD_REQUEST).bodyJson()
				.extractingPath("$.errors.appliedStatus").isEqualTo("지원 상태를 선택해 주세요.");
		verifyNoInteractions(jobService);
	}

	@Test
	void archivesAndUnarchivesJob() {
		given(jobService.archive(1L, null)).willReturn(response());
		given(jobService.unarchive(1L)).willReturn(response());

		assertThat(mvc.put().uri("/api/jobs/1/archive")).hasStatusOk().bodyJson().extractingPath("$.id").isEqualTo(1);
		assertThat(mvc.delete().uri("/api/jobs/1/archive")).hasStatusOk().bodyJson().extractingPath("$.id")
				.isEqualTo(1);
		verify(jobService, never()).delete(any());
	}

	@Test
	void archivesWithTheGivenTime() {
		JobArchiveRequest request = new JobArchiveRequest(Instant.parse("2026-12-01T00:00:00Z"));
		given(jobService.archive(1L, request)).willReturn(response());

		assertThat(putArchive("2026-12-01T00:00:00Z")).hasStatusOk();
		verify(jobService).archive(1L, request);
	}

	@Test
	void rejectsArchivingInTheFuture() {
		assertThat(putArchive("2999-01-01T00:00:00Z")).hasStatus(HttpStatus.BAD_REQUEST).bodyJson()
				.extractingPath("$.errors.archivedAt").isEqualTo("보관한 시각은 미래일 수 없습니다.");
		verifyNoInteractions(jobService);
	}

	@Test
	void returnsNotFoundWhenArchivingMissingJob() {
		given(jobService.archive(9L, null)).willThrow(new ResourceNotFoundException("Job 9 was not found"));

		assertThat(mvc.put().uri("/api/jobs/9/archive")).hasStatus(HttpStatus.NOT_FOUND);
	}

	private MvcTestResult putArchive(String archivedAt) {
		return mvc.put().uri("/api/jobs/1/archive").contentType(MediaType.APPLICATION_JSON)
				.content("{\"archivedAt\":\"" + archivedAt + "\"}").exchange();
	}

	private MvcTestResult post(String body) {
		return mvc.post().uri("/api/jobs").contentType(MediaType.APPLICATION_JSON).content(body).exchange();
	}

	private MvcTestResult putStatus(String body) {
		return mvc.put().uri("/api/jobs/1/status").contentType(MediaType.APPLICATION_JSON).content(body).exchange();
	}

	private MvcTestResult put(String body) {
		return mvc.put().uri("/api/jobs/1").contentType(MediaType.APPLICATION_JSON).content(body).exchange();
	}

	private static JobResponse response() {
		Instant created = Instant.parse("2026-12-01T00:00:00Z");
		return new JobResponse(1L, new CompanyResponse(2L, "Acme", null, null), "Developer", null, null, null,
				ApplicationStatus.SAVED, null, null, DEADLINE, null, null, null, null, null, null, null, null, null, true,
				null, created, created);
	}
}
