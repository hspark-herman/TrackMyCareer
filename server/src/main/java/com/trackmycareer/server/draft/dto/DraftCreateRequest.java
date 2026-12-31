package com.trackmycareer.server.draft.dto;

import java.time.Instant;
import java.util.Map;

import com.trackmycareer.server.draft.domain.DraftKind;
import jakarta.validation.constraints.NotNull;

/**
 * Saves a new draft.
 *
 * @param content the values of the form, which are not checked
 * @param savedAt when a deleted draft was last saved, to bring it back as it was. Without it, that is now
 */
public record DraftCreateRequest(
		@NotNull(message = "임시 저장할 종류를 선택해 주세요.") DraftKind kind,
		@NotNull(message = "임시 저장할 내용이 없습니다.") Map<String, Object> content,
		Instant savedAt) {
}
