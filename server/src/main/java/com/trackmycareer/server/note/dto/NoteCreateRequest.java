package com.trackmycareer.server.note.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record NoteCreateRequest(
		@NotNull(message = "공고를 선택해 주세요.") Long jobId,
		@NotBlank(message = "메모 내용을 입력해 주세요.") String note) {
}
