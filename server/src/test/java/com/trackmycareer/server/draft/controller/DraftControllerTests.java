package com.trackmycareer.server.draft.controller;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.draft.domain.DraftKind;
import com.trackmycareer.server.draft.dto.DraftCreateRequest;
import com.trackmycareer.server.draft.dto.DraftResponse;
import com.trackmycareer.server.draft.dto.DraftUpdateRequest;
import com.trackmycareer.server.draft.service.DraftService;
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

@WebMvcTest(DraftController.class)
class DraftControllerTests {

	private static final Instant SAVED_AT = Instant.parse("2026-12-30T01:40:00Z");

	private static final Map<String, Object> CONTENT = Map.of("jobTitle", "Developer");

	private static final DraftResponse RESPONSE = new DraftResponse(5L, DraftKind.JOB, CONTENT, SAVED_AT);

	private static final String JSON = """
			{"id":5,"kind":"JOB","content":{"jobTitle":"Developer"},"savedAt":"2026-12-30T01:40:00Z"}""";

	@Autowired
	private MockMvcTester mvc;

	@MockitoBean
	private DraftService draftService;

	@Test
	void listsDraftsOfOneKind() {
		given(draftService.findAll(DraftKind.JOB)).willReturn(List.of(RESPONSE));

		assertThat(mvc.get().uri("/api/drafts?kind=JOB")).hasStatusOk().bodyJson().isStrictlyEqualTo("[" + JSON + "]");
	}

	@Test
	void requiresAKindToList() {
		assertThat(mvc.get().uri("/api/drafts")).hasStatus(HttpStatus.BAD_REQUEST);
	}

	@Test
	void getsDraft() {
		given(draftService.findById(5L)).willReturn(RESPONSE);

		assertThat(mvc.get().uri("/api/drafts/5")).hasStatusOk().bodyJson().isStrictlyEqualTo(JSON);
	}

	@Test
	void returnsNotFoundForMissingDraft() {
		given(draftService.findById(9L)).willThrow(new ResourceNotFoundException("Draft 9 was not found"));

		assertThat(mvc.get().uri("/api/drafts/9")).hasStatus(HttpStatus.NOT_FOUND);
	}

	@Test
	void createsDraft() {
		given(draftService.create(new DraftCreateRequest(DraftKind.JOB, CONTENT, null))).willReturn(RESPONSE);

		MvcTestResult result = mvc.post().uri("/api/drafts").contentType(MediaType.APPLICATION_JSON).content("""
				{"kind":"JOB","content":{"jobTitle":"Developer"}}""").exchange();

		assertThat(result).hasStatus(HttpStatus.CREATED).hasHeader("Location", "http://localhost/api/drafts/5");
		assertThat(result).bodyJson().isStrictlyEqualTo(JSON);
	}

	@ParameterizedTest
	@CsvSource(delimiter = '|', quoteCharacter = '`', textBlock = """
			kind    | {"content":{}}
			kind    | {"kind":"NOTE","content":{}}
			content | {"kind":"JOB"}
			content | {"kind":"JOB","content":"text"}
			""")
	void rejectsInvalidCreate(String field, String body) {
		assertThat(mvc.post().uri("/api/drafts").contentType(MediaType.APPLICATION_JSON).content(body))
				.hasStatus(HttpStatus.BAD_REQUEST).bodyJson().extractingPath("$.errors." + field).asString()
				.isNotBlank();
		verifyNoInteractions(draftService);
	}

	@Test
	void updatesDraft() {
		given(draftService.update(5L, new DraftUpdateRequest(CONTENT))).willReturn(RESPONSE);

		assertThat(mvc.put().uri("/api/drafts/5").contentType(MediaType.APPLICATION_JSON).content("""
				{"content":{"jobTitle":"Developer"}}""")).hasStatusOk().bodyJson().isStrictlyEqualTo(JSON);
	}

	@Test
	void deletesDraft() {
		assertThat(mvc.delete().uri("/api/drafts/5")).hasStatus(HttpStatus.NO_CONTENT);
		verify(draftService).delete(5L);
	}

	@Test
	void returnsNotFoundWhenDeletingMissingDraft() {
		willThrow(new ResourceNotFoundException("Draft 9 was not found")).given(draftService).delete(9L);

		assertThat(mvc.delete().uri("/api/drafts/9")).hasStatus(HttpStatus.NOT_FOUND);
	}
}
