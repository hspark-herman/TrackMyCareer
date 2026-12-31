package com.trackmycareer.server.job.repository;

import java.time.LocalDateTime;

import com.trackmycareer.server.job.domain.WorkType;

/**
 * The conditions of a job search. Null matches every job.
 * @param pattern a LIKE pattern for the text search, which uses {@code !} as its escape character
 * @param locationPattern a LIKE pattern of the same kind, or null
 */
public record JobFilter(String pattern, Long companyId, String source, WorkType workType, String locationPattern,
		DeadlineRange deadline) {

	/**
	 * Deadlines from a moment until just before another one, or jobs without any deadline when {@code missing}.
	 */
	public record DeadlineRange(LocalDateTime from, LocalDateTime until, boolean missing) {

		public static DeadlineRange between(LocalDateTime from, LocalDateTime until) {
			return new DeadlineRange(from, until, false);
		}

		public static DeadlineRange none() {
			return new DeadlineRange(null, null, true);
		}
	}
}
