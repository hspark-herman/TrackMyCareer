package com.trackmycareer.server.draft.dto;

import java.util.Map;

import jakarta.validation.constraints.NotNull;

public record DraftUpdateRequest(@NotNull(message = "임시 저장할 내용이 없습니다.") Map<String, Object> content) {
}
