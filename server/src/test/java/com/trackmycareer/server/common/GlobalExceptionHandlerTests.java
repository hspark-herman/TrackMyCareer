package com.trackmycareer.server.common;

import com.trackmycareer.server.job.controller.JobController;
import com.trackmycareer.server.job.service.JobService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;

/**
 * Checks the shared error responses through the job endpoints.
 */
@WebMvcTest(JobController.class)
@ExtendWith(OutputCaptureExtension.class)
class GlobalExceptionHandlerTests {

	@Autowired
	private MockMvcTester mvc;

	@MockitoBean
	private JobService jobService;

	@Test
	void explainsEveryInvalidFieldInKoreanWhateverTheLanguage() {
		MvcTestResult result = mvc.post().uri("/api/jobs").header("Accept-Language", "en")
				.contentType(MediaType.APPLICATION_JSON).content("{}").exchange();

		assertThat(result).hasStatus(HttpStatus.BAD_REQUEST).bodyJson().isLenientlyEqualTo("""
				{"title":"잘못된 요청","status":400,
				"detail":"입력값을 확인해 주세요. 회사를 선택해 주세요. 공고 제목을 입력해 주세요.",
				"errors":{"companyId":"회사를 선택해 주세요.","jobTitle":"공고 제목을 입력해 주세요."}}""");
	}

	@ParameterizedTest
	@CsvSource(delimiter = '|', quoteCharacter = '`', textBlock = """
			appliedStatus | "NOPE" | appliedStatus 값 'NOPE'은(는) 사용할 수 없습니다. 가능한 값: SAVED, APPLIED, INTERVIEWING, OFFER, REJECTED, WITHDRAWN.
			deadline | "31/12/2026" | deadline은(는) 2026-12-31T14:00 같은 날짜와 시간 형식이어야 합니다.
			companyId | "abc" | companyId은(는) 숫자여야 합니다.
			companyId | 99999999999999999999 | companyId은(는) 숫자여야 합니다.
			jobTitle | {} | jobTitle 값의 형식이 올바르지 않습니다.
			""")
	void explainsUnreadableField(String field, String value, String message) {
		MvcTestResult result = post("{\"" + field + "\":" + value + "}");

		assertProblem(result, HttpStatus.BAD_REQUEST, "잘못된 요청", message);
		assertThat(result).bodyJson().extractingPath("$.errors." + field).isEqualTo(message);
	}

	@Test
	void explainsBrokenJsonAndMissingBody() {
		assertProblem(post("{"), HttpStatus.BAD_REQUEST, "잘못된 요청", "요청 본문의 JSON 형식이 올바르지 않습니다.");
		assertProblem(post(""), HttpStatus.BAD_REQUEST, "잘못된 요청", "요청 본문이 비어 있습니다.");
	}

	@Test
	void explainsEveryInvalidListParameter() {
		MvcTestResult result = mvc.get().uri("/api/jobs?status=NOPE&page=x&size=999").exchange();

		assertThat(result).hasStatus(HttpStatus.BAD_REQUEST).bodyJson().extractingPath("$.errors").asMap()
				.containsOnlyKeys("status", "page", "size").containsEntry("page", "page은(는) 숫자여야 합니다.")
				.containsEntry("size", "한 페이지에는 1개에서 100개까지 볼 수 있습니다.");
	}

	@Test
	void explainsPathAndParameterProblems() {
		assertProblem(mvc.get().uri("/api/jobs/abc").exchange(), HttpStatus.BAD_REQUEST, "잘못된 요청",
				"id은(는) 숫자여야 합니다.");
		assertProblem(mvc.get().uri("/api/jobs/duplicates").exchange(), HttpStatus.BAD_REQUEST, "잘못된 요청",
				"필수 항목이 빠졌습니다: url");
		assertProblem(mvc.get().uri("/api/nope").exchange(), HttpStatus.NOT_FOUND, "찾을 수 없음",
				"요청한 주소를 찾을 수 없습니다: /api/nope");
	}

	@Test
	void explainsUnsupportedMethodAndContentType() {
		MvcTestResult method = mvc.delete().uri("/api/jobs").exchange();
		assertThat(method).hasStatus(HttpStatus.METHOD_NOT_ALLOWED).containsHeader("Allow");
		assertThat(method).bodyJson().extractingPath("$.detail").asString()
				.startsWith("이 주소는 DELETE 요청을 지원하지 않습니다. 가능한 방식: ").contains("GET", "POST");

		MvcTestResult type = mvc.post().uri("/api/jobs").contentType(MediaType.TEXT_PLAIN).content("x").exchange();
		assertProblem(type, HttpStatus.UNSUPPORTED_MEDIA_TYPE, "지원하지 않는 형식",
				"지원하지 않는 Content-Type입니다. application/json으로 보내 주세요.");
	}

	@Test
	void explainsMissingAndConflictingResources() {
		given(jobService.findById(9L)).willThrow(new ResourceNotFoundException("공고(id: 9)를 찾을 수 없습니다."));
		given(jobService.findById(8L)).willThrow(new ConflictException("충돌 이유"));

		assertProblem(mvc.get().uri("/api/jobs/9").exchange(), HttpStatus.NOT_FOUND, "찾을 수 없음",
				"공고(id: 9)를 찾을 수 없습니다.");
		assertProblem(mvc.get().uri("/api/jobs/8").exchange(), HttpStatus.CONFLICT, "요청 충돌", "충돌 이유");
	}

	@Test
	void logsUnexpectedErrorWithoutExposingIt(CapturedOutput output) {
		given(jobService.findById(1L)).willThrow(new IllegalStateException("internal secret"));

		MvcTestResult result = mvc.get().uri("/api/jobs/1").exchange();

		assertProblem(result, HttpStatus.INTERNAL_SERVER_ERROR, "서버 오류",
				"서버에서 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
		assertThat(result).bodyText().doesNotContain("internal secret");
		assertThat(output).contains("internal secret");
	}

	private MvcTestResult post(String body) {
		return mvc.post().uri("/api/jobs").contentType(MediaType.APPLICATION_JSON).content(body).exchange();
	}

	private static void assertProblem(MvcTestResult result, HttpStatus status, String title, String detail) {
		assertThat(result).hasStatus(status).hasContentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON);
		assertThat(result).bodyJson().extractingPath("$.title").isEqualTo(title);
		assertThat(result).bodyJson().extractingPath("$.detail").isEqualTo(detail);
	}
}
