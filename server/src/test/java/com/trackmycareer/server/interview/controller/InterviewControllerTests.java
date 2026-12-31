package com.trackmycareer.server.interview.controller;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.interview.domain.InterviewFormat;
import com.trackmycareer.server.interview.domain.InterviewType;
import com.trackmycareer.server.interview.domain.Reminders;
import com.trackmycareer.server.interview.dto.CalendarFile;
import com.trackmycareer.server.interview.dto.InterviewOverlapRequest;
import com.trackmycareer.server.interview.dto.InterviewOverlapsResponse;
import com.trackmycareer.server.interview.dto.InterviewRequest;
import com.trackmycareer.server.interview.dto.InterviewResponse;
import com.trackmycareer.server.interview.dto.InterviewerDto;
import com.trackmycareer.server.interview.service.InterviewService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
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

	private static final LocalDateTime TIME = LocalDateTime.of(2027, 1, 10, 14, 0);

	private static final InterviewRequest REQUEST = new InterviewRequest(1L, InterviewType.ON_SITE_FINAL, "최종 면접", 4, 4,
			TIME, ZoneId.of("Asia/Singapore"), 60, InterviewFormat.ON_SITE, "서울 성수", null,
			List.of(new InterviewerDto("김서연", null)), null, null, null, null, new Reminders(true, true, false));

	private static final InterviewResponse RESPONSE = new InterviewResponse(5L, 1L, "백엔드 개발자",
			"도담페이", "결제·정산", TIME.plusHours(1), TIME,
			"Asia/Singapore", 60, "최종 면접", InterviewType.ON_SITE_FINAL, 4, 4, InterviewFormat.ON_SITE, "서울 성수", null, null,
			null, null, List.of(new InterviewerDto("김서연", null)), new Reminders(true, true, false));

	private static final String JSON = """
			{"id":5,"jobId":1,"jobTitle":"백엔드 개발자","companyName":"도담페이","team":"결제·정산",
			"interviewAt":"2027-01-10T15:00:00","enteredAt":"2027-01-10T14:00:00",
			"timeZone":"Asia/Singapore","durationMinutes":60,"title":"최종 면접","type":"ON_SITE_FINAL","stage":4,
			"stageTotal":4,"format":"ON_SITE","place":"서울 성수","prepNote":null,"review":null,"result":null,
			"resultDate":null,"interviewers":[{"name":"김서연","role":null}],
			"reminders":{"before24h":true,"before1h":true,"before10m":false}}""";

	private static final String BODY = """
			{"jobId":1,"type":"ON_SITE_FINAL","title":" 최종 면접 ","stage":4,"stageTotal":4,"enteredAt":"2027-01-10T14:00",
			"timeZone":"Asia/Singapore","durationMinutes":60,"format":"ON_SITE","place":" 서울 성수 ","prepNote":" ",
			"interviewers":[{"name":" 김서연 ","role":" "}],
			"reminders":{"before24h":true,"before1h":true,"before10m":false}}""";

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
	void exportsUpcomingInterviewsAsACalendarFile() {
		given(interviewService.exportUpcoming()).willReturn(new CalendarFile("BEGIN:VCALENDAR\r\n면접\r\n", 3));

		assertThat(mvc.get().uri("/api/interviews/calendar")).hasStatusOk()
				.hasContentType("text/calendar;charset=UTF-8").hasHeader("X-Row-Count", "3")
				.hasBodyTextEqualTo("BEGIN:VCALENDAR\r\n면접\r\n").headers()
				.hasHeaderSatisfying("Content-Disposition", (values) -> assertThat(values).singleElement().asString()
						.matches("attachment; filename=\"track-my-career-interviews-[-0-9]{15}\\.ics\""));
	}

	@Test
	void listsInterviewsOfEveryJob() {
		given(interviewService.findAll()).willReturn(List.of(RESPONSE));

		assertThat(mvc.get().uri("/api/interviews")).hasStatusOk().bodyJson().isStrictlyEqualTo("[" + JSON + "]");
	}

	@Test
	void listsInterviewsOfCompany() {
		given(interviewService.findAllOfCompany(2L)).willReturn(List.of(RESPONSE));

		assertThat(mvc.get().uri("/api/interviews?companyId=2")).hasStatusOk().bodyJson().extractingPath("$[0].id")
				.isEqualTo(5);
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
		given(interviewService.create(REQUEST, null)).willReturn(RESPONSE);

		MvcTestResult result = post(BODY);

		assertThat(result).hasStatus(HttpStatus.CREATED).hasHeader("Location", "http://localhost/api/interviews/5");
		assertThat(result).bodyJson().isStrictlyEqualTo(JSON);
	}

	@Test
	void updatesInterview() {
		given(interviewService.update(5L, REQUEST)).willReturn(RESPONSE);

		assertThat(put(BODY)).hasStatusOk().bodyJson().isStrictlyEqualTo(JSON);
	}

	@Test
	void saysEverythingThatIsMissing() {
		MvcTestResult result = post("{}");

		assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
		assertThat(result).bodyJson().extractingPath("$.errors").asMap().containsOnlyKeys("jobId", "type", "title",
				"enteredAt", "timeZone", "durationMinutes", "format");
		verifyNoInteractions(interviewService);
	}

	@ParameterizedTest
	@CsvSource(delimiter = '|', quoteCharacter = '`', textBlock = """
			title                | "title":" 최종 면접 " | "title":" "
			type                 | "type":"ON_SITE_FINAL" | "type":"phone"
			enteredAt            | "2027-01-10T14:00" | "2027-01-10"
			timeZone             | "Asia/Singapore" | "Asia/Nowhere"
			durationMinutes      | "durationMinutes":60 | "durationMinutes":0
			durationMinutes      | "durationMinutes":60 | "durationMinutes":1441
			stage                | "stage":4, | "stage":5,
			stage                | "stage":4, | "stage":0,
			stage                | "stage":4, | ``
			interviewers[0].name | " 김서연 " | " "
			""")
	void rejectsInvalidValues(String field, String valid, String invalid) {
		String body = BODY.replace(valid, invalid);
		assertThat(body).isNotEqualTo(BODY);

		assertInvalid(post(body), field);
		assertInvalid(put(body), field);
	}

	@Test
	void limitsTheTitleTo255Characters() {
		assertInvalid(post(BODY.replace("최종 면접", "a".repeat(256))), "title");
	}

	@Test
	void findsOverlaps() {
		given(interviewService.findOverlaps(new InterviewOverlapRequest(TIME, ZoneId.of("Asia/Singapore"), 30, 7L)))
				.willReturn(new InterviewOverlapsResponse(TIME.plusHours(1), List
						.of(new InterviewOverlapsResponse.Overlap(6L, "도담페이", "기술 면접", TIME.plusHours(1), 60))));

		assertThat(mvc.get().uri(
				"/api/interviews/overlaps?enteredAt=2027-01-10T14:00&timeZone=Asia/Singapore&durationMinutes=30&excludeId=7"))
				.hasStatusOk().bodyJson().isStrictlyEqualTo("""
						{"interviewAt":"2027-01-10T15:00:00","overlaps":[{"id":6,"companyName":"도담페이","title":"기술 면접",
						"interviewAt":"2027-01-10T15:00:00","durationMinutes":60}]}""");
	}

	@Test
	void needsATimeToFindOverlaps() {
		assertInvalid(mvc.get().uri("/api/interviews/overlaps?timeZone=Asia/Seoul&durationMinutes=30").exchange(),
				"enteredAt");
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
		assertThat(result).bodyJson().extractingPath("$.errors").asMap().extractingByKey(field).asString().isNotBlank();
		verifyNoInteractions(interviewService);
	}

	private MvcTestResult post(String body) {
		return mvc.post().uri("/api/interviews").contentType(MediaType.APPLICATION_JSON).content(body).exchange();
	}

	private MvcTestResult put(String body) {
		return mvc.put().uri("/api/interviews/5").contentType(MediaType.APPLICATION_JSON).content(body).exchange();
	}
}
