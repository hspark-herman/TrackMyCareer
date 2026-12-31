package com.trackmycareer.server.note.repository;

import java.util.List;

import com.trackmycareer.server.note.domain.Note;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NoteRepository extends JpaRepository<Note, Long> {

	List<Note> findAllByJobIdOrderByCreatedAtDescIdDesc(Long jobId);

	@EntityGraph(attributePaths = { "job", "job.company" })
	List<Note> findAllByJobArchivedAtIsNullOrderByCreatedAtDescIdDesc();

	@EntityGraph(attributePaths = { "job", "job.company" })
	List<Note> findAllByJobCompanyIdAndJobArchivedAtIsNullOrderByCreatedAtDescIdDesc(Long companyId);
}
