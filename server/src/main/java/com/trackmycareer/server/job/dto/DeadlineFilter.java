package com.trackmycareer.server.job.dto;

/**
 * Which deadlines a list of jobs contains. The first three start now, so a deadline earlier today is only
 * {@code PASSED}.
 */
public enum DeadlineFilter {
	TODAY,
	WITHIN_7_DAYS,
	WITHIN_30_DAYS,
	PASSED,
	NONE
}
