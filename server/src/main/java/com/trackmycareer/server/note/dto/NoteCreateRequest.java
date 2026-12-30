package com.trackmycareer.server.note.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record NoteCreateRequest(@NotNull Long jobId, @NotBlank String note) {
}
