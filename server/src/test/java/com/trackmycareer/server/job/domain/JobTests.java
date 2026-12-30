package com.trackmycareer.server.job.domain;

import java.time.LocalDate;

import com.trackmycareer.server.company.domain.Company;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import static org.assertj.core.api.Assertions.assertThat;

class JobTests {

	private static final LocalDate TODAY = LocalDate.of(2026, 12, 30);

	private final Job job = new Job(new Company("Acme"), "Developer");

	@Test
	void savedJobIsExpiredOnlyAfterItsDeadline() {
		job.setDeadline(TODAY.minusDays(1));
		assertThat(job.isExpired(TODAY)).isTrue();

		job.setDeadline(TODAY);
		assertThat(job.isExpired(TODAY)).isFalse();
	}

	@Test
	void jobWithoutDeadlineIsNotExpired() {
		assertThat(job.isExpired(TODAY)).isFalse();
	}

	@ParameterizedTest
	@EnumSource(value = ApplicationStatus.class, names = "SAVED", mode = EnumSource.Mode.EXCLUDE)
	void onlySavedJobsExpire(ApplicationStatus status) {
		job.setAppliedStatus(status);
		job.setDeadline(TODAY.minusDays(1));

		assertThat(job.isExpired(TODAY)).isFalse();
	}
}
