package com.trackmycareer.server.job.dto;

import java.time.LocalDate;

import com.trackmycareer.server.job.domain.ApplicationStatus;
import jakarta.validation.constraints.NotNull;

/**
 * Changes only the status, the applied date, and the first response date. All are saved exactly as given, so sending the
 * earlier values undoes a change.
 */
public record JobStatusRequest(
		@NotNull(message = "지원 상태를 선택해 주세요.") ApplicationStatus appliedStatus,
		LocalDate appliedDate,
		LocalDate firstResponseDate) {
}
