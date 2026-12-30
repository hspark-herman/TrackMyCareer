package com.trackmycareer.server.note.dto;

import jakarta.validation.constraints.NotBlank;

public record NoteUpdateRequest(@NotBlank String note) {
}
