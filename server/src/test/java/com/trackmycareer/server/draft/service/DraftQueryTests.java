package com.trackmycareer.server.draft.service;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;

import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.company.domain.Company;
import com.trackmycareer.server.draft.domain.DraftKind;
import com.trackmycareer.server.draft.dto.DraftCreateRequest;
import com.trackmycareer.server.draft.dto.DraftResponse;
import com.trackmycareer.server.draft.dto.DraftUpdateRequest;
import com.trackmycareer.server.interview.domain.InterviewFormat;
import com.trackmycareer.server.interview.domain.InterviewType;
import com.trackmycareer.server.interview.dto.InterviewRequest;
import com.trackmycareer.server.interview.service.InterviewService;
import com.trackmycareer.server.job.domain.Job;
import com.trackmycareer.server.job.dto.JobRequest;
import com.trackmycareer.server.job.service.JobService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jackson.autoconfigure.JacksonAutoConfiguration;
import org.springframework.boot.autoconfigure.ImportAutoConfiguration;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.context.annotation.Import;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

/** Drafts are JSON in the database, so these tests save and read real rows. */
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@ImportAutoConfiguration(JacksonAutoConfiguration.class)
@Import({ DraftService.class, JobService.class, InterviewService.class })
class DraftQueryTests {

	private static final Instant LONG_AGO = Instant.parse("2020-01-01T00:00:00Z");

	@Autowired
	private DraftService draftService;

	@Autowired
	private JobService jobService;

	@Autowired
	private InterviewService interviewService;

	@Autowired
	private TestEntityManager entityManager;

	@Test
	void keepsTheContentAsItWasTyped() {
		Map<String, Object> content = Map.of("jobTitle", " \"따옴표\"\n둘째 줄 ", "salaryMin", "55,000,000", "rejectJob",
				false, "interviewers", List.of(Map.of("name", "김서연", "role", "")));

		Long id = draftService.create(new DraftCreateRequest(DraftKind.INTERVIEW, content, null)).id();
		entityManager.clear();

		assertThat(draftService.findById(id).content()).isEqualTo(content);
	}

	@Test
	void updatesTheSameDraftAndItsTime() {
		Long id = draftService.create(new DraftCreateRequest(DraftKind.JOB, Map.of("jobTitle", "a"), LONG_AGO)).id();
		Instant before = Instant.now().minusSeconds(1);

		draftService.update(id, new DraftUpdateRequest(Map.of("jobTitle", "ab")));
		entityManager.clear();

		DraftResponse draft = draftService.findById(id);
		assertThat(draft.content()).isEqualTo(Map.of("jobTitle", "ab"));
		assertThat(draft.savedAt()).isAfter(before);
	}

	@Test
	void listsOneKindWithTheLastSavedFirst() {
		Long old = draftService.create(new DraftCreateRequest(DraftKind.JOB, Map.of(), LONG_AGO)).id();
		Long interview = draftService.create(new DraftCreateRequest(DraftKind.INTERVIEW, Map.of(), null)).id();
		Long recent = draftService.create(new DraftCreateRequest(DraftKind.JOB, Map.of(), LONG_AGO.plusSeconds(1))).id();

		assertThat(draftService.findAll(DraftKind.JOB)).extracting(DraftResponse::id).containsSubsequence(recent, old)
				.doesNotContain(interview);
		// An undone deletion keeps the time of the last save.
		assertThat(draftService.findById(old).savedAt()).isEqualTo(LONG_AGO);
	}

	@Test
	void savingAJobRemovesItsDraft() {
		Company company = entityManager.persist(new Company("DraftQueryTests"));
		Long draft = draftService.create(new DraftCreateRequest(DraftKind.JOB, Map.of(), null)).id();

		jobService.create(job(company), draft);

		assertGone(draft);
	}

	@Test
	void savingAnInterviewRemovesItsDraft() {
		Company company = entityManager.persist(new Company("DraftQueryTests"));
		Job job = entityManager.persist(new Job(company, "Developer"));
		Long draft = draftService.create(new DraftCreateRequest(DraftKind.INTERVIEW, Map.of(), null)).id();

		interviewService.create(new InterviewRequest(job.getId(), InterviewType.TECHNICAL, "면접", null, null,
				LocalDateTime.of(2999, 1, 10, 14, 0), ZoneId.of("Asia/Seoul"), 60, InterviewFormat.VIDEO, null, null,
				null, null, null, null, null, null), draft);

		assertGone(draft);
	}

	@Test
	void savingAJobLeavesOtherDraftsAloneAndAllowsAMissingOne() {
		Company company = entityManager.persist(new Company("DraftQueryTests"));
		Long interview = draftService.create(new DraftCreateRequest(DraftKind.INTERVIEW, Map.of(), null)).id();
		Long other = draftService.create(new DraftCreateRequest(DraftKind.JOB, Map.of(), null)).id();

		jobService.create(job(company), interview);
		jobService.create(job(company), Long.MAX_VALUE);

		entityManager.flush();
		entityManager.clear();
		assertThat(draftService.findById(interview)).isNotNull();
		assertThat(draftService.findById(other)).isNotNull();
	}

	@Test
	void deletesDraft() {
		Long id = draftService.create(new DraftCreateRequest(DraftKind.JOB, Map.of(), null)).id();

		draftService.delete(id);

		assertGone(id);
		assertThatExceptionOfType(ResourceNotFoundException.class).isThrownBy(() -> draftService.delete(id))
				.withMessageContaining("임시 저장(id: " + id + ")");
	}

	private void assertGone(Long id) {
		entityManager.flush();
		entityManager.clear();
		assertThatExceptionOfType(ResourceNotFoundException.class).isThrownBy(() -> draftService.findById(id));
	}

	private static JobRequest job(Company company) {
		return new JobRequest(company.getId(), "Developer", null, null, null, null, null, null, null, null, null, null,
				null, null, null, null);
	}
}
