package com.trackmycareer.server.job.domain;

import java.time.LocalDateTime;

import com.trackmycareer.server.company.domain.Company;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import static org.assertj.core.api.Assertions.assertThat;

class JobTests {

	private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 30, 18, 0, 30);

	private final Job job = new Job(new Company("Acme"), "Developer");

	@Test
	void savedJobIsExpiredOnlyAfterItsDeadline() {
		job.setDeadline(LocalDateTime.of(2026, 12, 30, 17, 59));
		assertThat(job.isExpired(NOW)).isTrue();

		// The minute of the deadline still counts, so 23:59 means until midnight.
		job.setDeadline(LocalDateTime.of(2026, 12, 30, 18, 0));
		assertThat(job.isExpired(NOW)).isFalse();
	}

	@Test
	void jobWithoutDeadlineIsNotExpired() {
		assertThat(job.isExpired(NOW)).isFalse();
	}

	@ParameterizedTest
	@EnumSource(value = ApplicationStatus.class, names = "SAVED", mode = EnumSource.Mode.EXCLUDE)
	void onlySavedJobsExpire(ApplicationStatus status) {
		job.setAppliedStatus(status);
		job.setDeadline(NOW.minusDays(1));

		assertThat(job.isExpired(NOW)).isFalse();
	}
}
