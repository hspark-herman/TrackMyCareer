package com.trackmycareer.server.note.repository;

import com.trackmycareer.server.note.domain.Note;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NoteRepository extends JpaRepository<Note, Long> {
}
