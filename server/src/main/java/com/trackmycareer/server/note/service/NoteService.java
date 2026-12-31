package com.trackmycareer.server.note.service;

import java.util.List;

import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.job.domain.Job;
import com.trackmycareer.server.job.repository.JobRepository;
import com.trackmycareer.server.note.domain.Note;
import com.trackmycareer.server.note.dto.NoteCreateRequest;
import com.trackmycareer.server.note.dto.NoteResponse;
import com.trackmycareer.server.note.dto.NoteUpdateRequest;
import com.trackmycareer.server.note.repository.NoteRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class NoteService {

	private final NoteRepository noteRepository;

	private final JobRepository jobRepository;

	/**
	 * Finds the notes of every job that is not archived, newest first.
	 */
	public List<NoteResponse> findAll() {
		return noteRepository.findAllByJobArchivedAtIsNullOrderByCreatedAtDescIdDesc().stream().map(this::toResponse)
				.toList();
	}

	public List<NoteResponse> findAll(Long jobId) {
		if (!jobRepository.existsById(jobId)) {
			throw jobNotFound(jobId);
		}
		return noteRepository.findAllByJobIdOrderByCreatedAtDescIdDesc(jobId).stream().map(this::toResponse).toList();
	}

	/**
	 * Finds the notes of a company, except those of archived jobs, newest first.
	 */
	public List<NoteResponse> findAllOfCompany(Long companyId) {
		return noteRepository.findAllByJobCompanyIdAndJobArchivedAtIsNullOrderByCreatedAtDescIdDesc(companyId).stream()
				.map(this::toResponse).toList();
	}

	public NoteResponse findById(Long id) {
		return toResponse(getNote(id));
	}

	@Transactional
	public NoteResponse create(NoteCreateRequest request) {
		Job job = jobRepository.findById(request.jobId()).orElseThrow(() -> jobNotFound(request.jobId()));
		Note note = new Note(job, request.note());
		return toResponse(noteRepository.saveAndFlush(note));
	}

	@Transactional
	public NoteResponse update(Long id, NoteUpdateRequest request) {
		Note note = getNote(id);
		note.setNote(request.note());
		return toResponse(noteRepository.saveAndFlush(note));
	}

	@Transactional
	public void delete(Long id) {
		noteRepository.delete(getNote(id));
	}

	private Note getNote(Long id) {
		return noteRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("메모(id: " + id + ")를 찾을 수 없습니다."));
	}

	private static ResourceNotFoundException jobNotFound(Long jobId) {
		return new ResourceNotFoundException("공고(id: " + jobId + ")를 찾을 수 없습니다.");
	}

	private NoteResponse toResponse(Note note) {
		Job job = note.getJob();
		return new NoteResponse(note.getId(), job.getId(), job.getJobTitle(), job.getCompany().getCompanyName(),
				note.getNote(), note.getCreatedAt());
	}
}
