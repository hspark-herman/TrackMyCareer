package com.trackmycareer.server.job.dto;

import java.time.Instant;

import jakarta.validation.constraints.PastOrPresent;

/**
 * Sending the time when the job was archived before undoes restoring it. Without a time, the job is archived now.
 */
public record JobArchiveRequest(
		@PastOrPresent(message = "보관한 시각은 미래일 수 없습니다.") Instant archivedAt) {
}
