package com.trackmycareer.server.interview.controller;

import java.time.LocalDateTime;
import java.util.List;

import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.interview.dto.InterviewCreateRequest;
import com.trackmycareer.server.interview.dto.InterviewResponse;
import com.trackmycareer.server.interview.dto.InterviewUpdateRequest;
import com.trackmycareer.server.interview.service.InterviewService;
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
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

@WebMvcTest(InterviewController.class)
class InterviewControllerTests {

	private static final InterviewResponse RESPONSE = new InterviewResponse(5L, 1L, LocalDateTime.of(2027, 1, 10, 14, 0),
			"phone", "30 minutes");

	private static final String JSON = """
			{"id":5,"jobId":1,"interviewAt":"2027-01-10T14:00:00","type":"phone","summary":"30 minutes"}""";

	@Autowired
	private MockMvcTester mvc;

	@MockitoBean
	private InterviewService interviewService;

	@Test
	void listsInterviewsOfJob() {
		given(interviewService.findAll(1L)).willReturn(List.of(RESPONSE));

		assertThat(mvc.get().uri("/api/interviews?jobId=1")).hasStatusOk().bodyJson()
				.isStrictlyEqualTo("[" + JSON + "]");
	}

	@Test
	void requiresJobIdToList() {
		assertThat(mvc.get().uri("/api/interviews")).hasStatus(HttpStatus.BAD_REQUEST);
	}

	@Test
	void returnsNotFoundWhenListingForMissingJob() {
		given(interviewService.findAll(9L)).willThrow(new ResourceNotFoundException("Job 9 was not found"));

		assertThat(mvc.get().uri("/api/interviews?jobId=9")).hasStatus(HttpStatus.NOT_FOUND);
	}

	@Test
	void getsInterview() {
		given(interviewService.findById(5L)).willReturn(RESPONSE);

		assertThat(mvc.get().uri("/api/interviews/5")).hasStatusOk().bodyJson().isStrictlyEqualTo(JSON);
	}

	@Test
	void createsInterview() {
		given(interviewService.create(new InterviewCreateRequest(1L, LocalDateTime.of(2027, 1, 10, 14, 0), "phone",
				"30 minutes")))
				.willReturn(RESPONSE);

		MvcTestResult result = post("""
				{"jobId":1,"interviewAt":"2027-01-10T14:00","type":"phone","summary":" 30 minutes "}""");

		assertThat(result).hasStatus(HttpStatus.CREATED).hasHeader("Location", "http://localhost/api/interviews/5");
		assertThat(result).bodyJson().isStrictlyEqualTo(JSON);
	}

	@ParameterizedTest
	@CsvSource(delimiter = '|', quoteCharacter = '`', textBlock = """
			jobId       | {"interviewAt":"2027-01-10T14:00"}
			interviewAt | {"jobId":1}
			""")
	void rejectsInvalidCreate(String field, String body) {
		assertInvalid(post(body), field);
	}

	@Test
	void updatesInterviewWithoutChangingItsJob() {
		given(interviewService.update(5L, new InterviewUpdateRequest(LocalDateTime.of(2027, 1, 11, 9, 30), null, null)))
				.willReturn(RESPONSE);

		assertThat(put("""
				{"jobId":99,"interviewAt":"2027-01-11T09:30","summary":" "}""")).hasStatusOk().bodyJson().isStrictlyEqualTo(JSON);
	}

	@Test
	void rejectsInvalidUpdate() {
		assertInvalid(put("{}"), "interviewAt");
	}

	@Test
	void limitsTypeTo100Characters() {
		String body = "{\"jobId\":1,\"interviewAt\":\"2027-01-10T14:00\",\"type\":\"" + "a".repeat(101) + "\"}";

		assertInvalid(post(body), "type");
		assertInvalid(put(body), "type");
	}

	@ParameterizedTest
	@ValueSource(strings = { "10/01/2027", "2027-01-10" })
	void rejectsMalformedDateAndDateWithoutTime(String value) {
		assertInvalid(post("{\"jobId\":1,\"interviewAt\":\"" + value + "\"}"), "interviewAt");
	}

	@Test
	void deletesInterview() {
		assertThat(mvc.delete().uri("/api/interviews/5")).hasStatus(HttpStatus.NO_CONTENT);
		verify(interviewService).delete(5L);
	}

	@Test
	void returnsNotFoundWhenDeletingMissingInterview() {
		willThrow(new ResourceNotFoundException("Interview 9 was not found")).given(interviewService).delete(9L);

		assertThat(mvc.delete().uri("/api/interviews/9")).hasStatus(HttpStatus.NOT_FOUND);
	}

	private void assertInvalid(MvcTestResult result, String field) {
		assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
		assertThat(result).bodyJson().extractingPath("$.errors." + field).asString().isNotBlank();
		verifyNoInteractions(interviewService);
	}

	private MvcTestResult post(String body) {
		return mvc.post().uri("/api/interviews").contentType(MediaType.APPLICATION_JSON).content(body).exchange();
	}

	private MvcTestResult put(String body) {
		return mvc.put().uri("/api/interviews/5").contentType(MediaType.APPLICATION_JSON).content(body).exchange();
	}
}
