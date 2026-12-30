package com.trackmycareer.server.note.dto;

import jakarta.validation.constraints.NotBlank;

public record NoteUpdateRequest(@NotBlank(message = "메모 내용을 입력해 주세요.") String note) {
}
