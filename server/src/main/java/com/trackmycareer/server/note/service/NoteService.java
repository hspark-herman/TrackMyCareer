package com.trackmycareer.server.note.service;

import com.trackmycareer.server.note.repository.NoteRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class NoteService {

	private final NoteRepository noteRepository;
}
