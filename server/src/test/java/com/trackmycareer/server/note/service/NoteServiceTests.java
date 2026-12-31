package com.trackmycareer.server.note.service;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.company.domain.Company;
import com.trackmycareer.server.job.domain.Job;
import com.trackmycareer.server.job.repository.JobRepository;
import com.trackmycareer.server.note.domain.Note;
import com.trackmycareer.server.note.dto.NoteCreateRequest;
import com.trackmycareer.server.note.dto.NoteResponse;
import com.trackmycareer.server.note.dto.NoteUpdateRequest;
import com.trackmycareer.server.note.repository.NoteRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class NoteServiceTests {

	private static final Instant CREATED = Instant.parse("2026-12-30T00:00:00Z");

	@Mock
	private NoteRepository noteRepository;

	@Mock
	private JobRepository jobRepository;

	@InjectMocks
	private NoteService noteService;

	@Test
	void findAllReturnsNotesOfJob() {
		given(jobRepository.existsById(1L)).willReturn(true);
		given(noteRepository.findAllByJobIdOrderByCreatedAtDescIdDesc(1L))
				.willReturn(List.of(note(6L, "second"), note(5L, "first")));

		assertThat(noteService.findAll(1L)).containsExactly(new NoteResponse(6L, 1L, "Developer", "Acme", "second", CREATED),
				new NoteResponse(5L, 1L, "Developer", "Acme", "first", CREATED));
	}

	@Test
	void findAllThrowsWhenJobIsMissing() {
		given(jobRepository.existsById(1L)).willReturn(false);

		assertThatExceptionOfType(ResourceNotFoundException.class).isThrownBy(() -> noteService.findAll(1L))
				.withMessageContaining("공고(id: 1)");
	}

	@Test
	void findByIdReturnsNote() {
		given(noteRepository.findById(5L)).willReturn(Optional.of(note(5L, "first")));

		assertThat(noteService.findById(5L)).isEqualTo(new NoteResponse(5L, 1L, "Developer", "Acme", "first", CREATED));
	}

	@Test
	void findByIdThrowsWhenMissing() {
		given(noteRepository.findById(5L)).willReturn(Optional.empty());

		assertThatExceptionOfType(ResourceNotFoundException.class).isThrownBy(() -> noteService.findById(5L));
	}

	@Test
	void createKeepsTextUnchanged() {
		given(jobRepository.findById(1L)).willReturn(Optional.of(job()));
		given(noteRepository.saveAndFlush(any(Note.class))).willAnswer((invocation) -> invocation.getArgument(0));

		NoteResponse response = noteService.create(new NoteCreateRequest(1L, "  line 1\nline 2\n"));

		assertThat(response.jobId()).isEqualTo(1L);
		assertThat(response.note()).isEqualTo("  line 1\nline 2\n");
	}

	@Test
	void createThrowsWhenJobIsMissing() {
		given(jobRepository.findById(1L)).willReturn(Optional.empty());

		assertThatExceptionOfType(ResourceNotFoundException.class)
				.isThrownBy(() -> noteService.create(new NoteCreateRequest(1L, "text")));
		verify(noteRepository, never()).saveAndFlush(any());
	}

	@Test
	void updateReplacesText() {
		Note note = note(5L, "first");
		given(noteRepository.findById(5L)).willReturn(Optional.of(note));
		given(noteRepository.saveAndFlush(note)).willReturn(note);

		assertThat(noteService.update(5L, new NoteUpdateRequest("changed")))
				.isEqualTo(new NoteResponse(5L, 1L, "Developer", "Acme", "changed", CREATED));
	}

	@Test
	void updateThrowsWhenMissing() {
		given(noteRepository.findById(5L)).willReturn(Optional.empty());

		assertThatExceptionOfType(ResourceNotFoundException.class)
				.isThrownBy(() -> noteService.update(5L, new NoteUpdateRequest("changed")));
	}

	@Test
	void deleteRemovesNote() {
		Note note = note(5L, "first");
		given(noteRepository.findById(5L)).willReturn(Optional.of(note));

		noteService.delete(5L);

		verify(noteRepository).delete(note);
	}

	@Test
	void deleteThrowsWhenMissing() {
		given(noteRepository.findById(5L)).willReturn(Optional.empty());

		assertThatExceptionOfType(ResourceNotFoundException.class).isThrownBy(() -> noteService.delete(5L));
	}

	private static Job job() {
		Job job = new Job(new Company("Acme"), "Developer");
		ReflectionTestUtils.setField(job, "id", 1L);
		return job;
	}

	private static Note note(Long id, String text) {
		Note note = new Note(job(), text);
		ReflectionTestUtils.setField(note, "id", id);
		ReflectionTestUtils.setField(note, "createdAt", CREATED);
		return note;
	}
}
