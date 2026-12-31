package com.trackmycareer.server.interview.service;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

import com.trackmycareer.server.company.domain.Company;
import com.trackmycareer.server.interview.domain.Interview;
import com.trackmycareer.server.interview.domain.InterviewFormat;
import com.trackmycareer.server.interview.domain.InterviewType;
import com.trackmycareer.server.interview.domain.Reminders;
import com.trackmycareer.server.interview.dto.InterviewOverlapRequest;
import com.trackmycareer.server.interview.dto.InterviewOverlapsResponse;
import com.trackmycareer.server.interview.dto.InterviewRequest;
import com.trackmycareer.server.interview.dto.InterviewResponse;
import com.trackmycareer.server.interview.dto.InterviewerDto;
import com.trackmycareer.server.job.domain.Job;
import org.assertj.core.api.InstanceOfAssertFactories;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.context.annotation.Import;

import static org.assertj.core.api.Assertions.assertThat;

/** The year is far away, so that interviews already in the database do not overlap. */
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(InterviewService.class)
class InterviewQueryTests {

	private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

	private static final LocalDateTime TIME = LocalDateTime.of(2999, 1, 10, 14, 0);

	@Autowired
	private InterviewService interviewService;

	@Autowired
	private TestEntityManager entityManager;

	private Company company;

	private Job job;

	@BeforeEach
	void addJob() {
		company = entityManager.persist(new Company("InterviewQueryTests"));
		job = entityManager.persist(new Job(company, "Developer"));
	}

	@Test
	void keepsTheReminders() {
		Long id = interviewService.create(request(), null).id();
		entityManager.clear();

		assertThat(interviewService.findById(id).reminders()).isEqualTo(new Reminders(true, false, true));
	}

	@Test
	void replacesInterviewersAndKeepsTheirOrder() {
		Long id = interviewService.create(request(new InterviewerDto("다", null), new InterviewerDto("가", "팀장")), null).id();
		interviewService.update(id, request(new InterviewerDto("나", null), new InterviewerDto("다", "임원")));
		entityManager.clear();

		List<InterviewResponse> interviews = interviewService.findAll(job.getId());

		assertThat(interviews).singleElement().extracting(InterviewResponse::interviewers).asInstanceOf(
				InstanceOfAssertFactories.list(InterviewerDto.class))
				.containsExactly(new InterviewerDto("나", null), new InterviewerDto("다", "임원"));
	}

	@Test
	void deletesInterviewersWithTheInterview() {
		Long id = interviewService.create(request(new InterviewerDto("가", null)), null).id();

		interviewService.delete(id);
		entityManager.flush();

		assertThat(interviewService.findAll(job.getId())).isEmpty();
	}

	@Test
	void leavesInterviewsOfArchivedJobsOutOfTheOverlaps() {
		Interview other = entityManager.persist(new Interview(job, TIME, "기술 면접"));
		entityManager.persist(new Interview(job, TIME.plusMinutes(60), "바로 다음 면접"));
		Job archived = new Job(company, "Archived");
		archived.archive(Instant.now());
		entityManager.persist(new Interview(entityManager.persist(archived), TIME, "보관한 공고의 면접"));

		assertThat(interviewService.findOverlaps(new InterviewOverlapRequest(TIME, SEOUL, 60, null)).overlaps())
				.extracting(InterviewOverlapsResponse.Overlap::id).containsExactly(other.getId());
	}

	@Test
	void listsInterviewsOfEveryJobExceptArchivedOnes() {
		job.setTeam("결제·정산");
		Job other = entityManager.persist(new Job(company, "Other"));
		Interview later = entityManager.persist(new Interview(other, TIME.plusDays(1), "나중 면접"));
		Long id = interviewService.create(request(new InterviewerDto("가", null), new InterviewerDto("나", null)), null).id();
		Job archived = new Job(company, "Archived");
		archived.archive(Instant.now());
		entityManager.persist(new Interview(entityManager.persist(archived), TIME, "보관한 공고의 면접"));
		entityManager.flush();
		entityManager.clear();

		List<InterviewResponse> interviews = interviewService.findAll().stream()
				.filter((interview) -> interview.companyName().equals("InterviewQueryTests")).toList();

		assertThat(interviews).extracting(InterviewResponse::id).containsExactly(id, later.getId());
		assertThat(interviews.getFirst().jobTitle()).isEqualTo("Developer");
		assertThat(interviews.getFirst().team()).isEqualTo("결제·정산");
		assertThat(interviews.getFirst().interviewers()).hasSize(2);
	}

	@Test
	void listsInterviewsOfCompanyExceptThoseOfArchivedJobs() {
		Interview interview = entityManager.persist(new Interview(job, TIME, "면접"));
		Job archived = new Job(company, "Archived");
		archived.archive(Instant.now());
		entityManager.persist(new Interview(entityManager.persist(archived), TIME, "보관한 공고의 면접"));
		Company other = entityManager.persist(new Company("InterviewQueryTests 2"));
		entityManager.persist(new Interview(entityManager.persist(new Job(other, "Other")), TIME, "다른 회사의 면접"));

		assertThat(interviewService.findAllOfCompany(company.getId())).extracting(InterviewResponse::id)
				.containsExactly(interview.getId());
	}

	private InterviewRequest request(InterviewerDto... interviewers) {
		return new InterviewRequest(job.getId(), InterviewType.TECHNICAL, "면접", null, null, TIME, SEOUL, 60,
				InterviewFormat.VIDEO, null, null, List.of(interviewers), null, null, null, null,
				new Reminders(true, false, true));
	}
}
