package com.trackmycareer.server.note.controller;

import java.time.Instant;
import java.util.List;

import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.note.dto.NoteCreateRequest;
import com.trackmycareer.server.note.dto.NoteResponse;
import com.trackmycareer.server.note.dto.NoteUpdateRequest;
import com.trackmycareer.server.note.service.NoteService;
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

@WebMvcTest(NoteController.class)
class NoteControllerTests {

	private static final NoteResponse RESPONSE = new NoteResponse(5L, 1L, "Developer", "Acme", "Call back",
			Instant.parse("2026-12-30T00:00:00Z"));

	private static final String JSON = """
			{"id":5,"jobId":1,"jobTitle":"Developer","companyName":"Acme","note":"Call back","createdAt":"2026-12-30T00:00:00Z"}""";

	@Autowired
	private MockMvcTester mvc;

	@MockitoBean
	private NoteService noteService;

	@Test
	void listsNotesOfJob() {
		given(noteService.findAll(1L)).willReturn(List.of(RESPONSE));

		assertThat(mvc.get().uri("/api/notes?jobId=1")).hasStatusOk().bodyJson()
				.isStrictlyEqualTo("[" + JSON + "]");
	}

	@Test
	void listsNotesOfCompany() {
		given(noteService.findAllOfCompany(2L)).willReturn(List.of(RESPONSE));

		assertThat(mvc.get().uri("/api/notes?companyId=2")).hasStatusOk().bodyJson()
				.isStrictlyEqualTo("[" + JSON + "]");
	}

	@Test
	void listsNotesOfEveryJob() {
		given(noteService.findAll()).willReturn(List.of(RESPONSE));

		assertThat(mvc.get().uri("/api/notes")).hasStatusOk().bodyJson().isStrictlyEqualTo("[" + JSON + "]");
	}

	@Test
	void returnsNotFoundWhenListingForMissingJob() {
		given(noteService.findAll(9L)).willThrow(new ResourceNotFoundException("Job 9 was not found"));

		assertThat(mvc.get().uri("/api/notes?jobId=9")).hasStatus(HttpStatus.NOT_FOUND);
	}

	@Test
	void getsNote() {
		given(noteService.findById(5L)).willReturn(RESPONSE);

		assertThat(mvc.get().uri("/api/notes/5")).hasStatusOk().bodyJson().isStrictlyEqualTo(JSON);
	}

	@Test
	void createsNote() {
		given(noteService.create(new NoteCreateRequest(1L, "Call back")))
				.willReturn(RESPONSE);

		MvcTestResult result = post("""
				{"jobId":1,"note":"Call back"}""");

		assertThat(result).hasStatus(HttpStatus.CREATED).hasHeader("Location", "http://localhost/api/notes/5");
		assertThat(result).bodyJson().isStrictlyEqualTo(JSON);
	}

	@ParameterizedTest
	@CsvSource(delimiter = '|', quoteCharacter = '`', textBlock = """
			jobId | {"note":"Call back"}
			note  | {"jobId":1}
			note  | {"jobId":1,"note":"  "}
			""")
	void rejectsInvalidCreate(String field, String body) {
		assertInvalid(post(body), field);
	}

	@Test
	void updatesNoteWithoutChangingItsJob() {
		given(noteService.update(5L, new NoteUpdateRequest("Changed")))
				.willReturn(RESPONSE);

		assertThat(put("""
				{"jobId":99,"note":"Changed"}""")).hasStatusOk().bodyJson().isStrictlyEqualTo(JSON);
	}

	@Test
	void rejectsInvalidUpdate() {
		assertInvalid(put("{}"), "note");
	}

	@Test
	void deletesNote() {
		assertThat(mvc.delete().uri("/api/notes/5")).hasStatus(HttpStatus.NO_CONTENT);
		verify(noteService).delete(5L);
	}

	@Test
	void returnsNotFoundWhenDeletingMissingNote() {
		willThrow(new ResourceNotFoundException("Note 9 was not found")).given(noteService).delete(9L);

		assertThat(mvc.delete().uri("/api/notes/9")).hasStatus(HttpStatus.NOT_FOUND);
	}

	private void assertInvalid(MvcTestResult result, String field) {
		assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
		assertThat(result).bodyJson().extractingPath("$.errors." + field).asString().isNotBlank();
		verifyNoInteractions(noteService);
	}

	private MvcTestResult post(String body) {
		return mvc.post().uri("/api/notes").contentType(MediaType.APPLICATION_JSON).content(body).exchange();
	}

	private MvcTestResult put(String body) {
		return mvc.put().uri("/api/notes/5").contentType(MediaType.APPLICATION_JSON).content(body).exchange();
	}
}
