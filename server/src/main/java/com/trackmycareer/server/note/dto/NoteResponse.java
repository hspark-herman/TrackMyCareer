package com.trackmycareer.server.note.dto;

import java.time.Instant;

public record NoteResponse(Long id, Long jobId, String note, Instant createdAt) {
}
