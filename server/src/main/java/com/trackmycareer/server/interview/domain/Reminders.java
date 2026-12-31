package com.trackmycareer.server.interview.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/**
 * How long before an interview the browser reminds of it. Only the frontend shows reminders.
 */
@Embeddable
public record Reminders(
		@Column(name = "remind_24h", nullable = false) boolean before24h,
		@Column(name = "remind_1h", nullable = false) boolean before1h,
		@Column(name = "remind_10m", nullable = false) boolean before10m) {

	public static final Reminders NONE = new Reminders(false, false, false);
}
