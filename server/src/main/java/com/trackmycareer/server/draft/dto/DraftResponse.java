package com.trackmycareer.server.draft.dto;

import java.time.Instant;
import java.util.Map;

import com.trackmycareer.server.draft.domain.DraftKind;

public record DraftResponse(Long id, DraftKind kind, Map<String, Object> content, Instant savedAt) {
}
