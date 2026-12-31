package com.trackmycareer.server.note.dto;

import java.time.Instant;

public record NoteResponse(Long id, Long jobId, String jobTitle, String companyName, String note, Instant createdAt) {
}
