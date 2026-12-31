package com.trackmycareer.server.interview.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.company.domain.Company;
import com.trackmycareer.server.draft.repository.DraftRepository;
import com.trackmycareer.server.interview.domain.Interview;
import com.trackmycareer.server.interview.domain.InterviewFormat;
import com.trackmycareer.server.interview.domain.InterviewResult;
import com.trackmycareer.server.interview.domain.InterviewType;
import com.trackmycareer.server.interview.domain.Interviewer;
import com.trackmycareer.server.interview.domain.Reminders;
import com.trackmycareer.server.interview.dto.InterviewOverlapRequest;
import com.trackmycareer.server.interview.dto.InterviewOverlapsResponse;
import com.trackmycareer.server.interview.dto.InterviewRequest;
import com.trackmycareer.server.interview.dto.InterviewResponse;
import com.trackmycareer.server.interview.dto.InterviewerDto;
import com.trackmycareer.server.interview.dto.UpcomingInterviewResponse;
import com.trackmycareer.server.interview.repository.InterviewRepository;
import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.domain.Job;
import com.trackmycareer.server.job.repository.JobRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;
import static org.assertj.core.api.Assertions.tuple;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class InterviewServiceTests {

	private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

	private static final LocalDateTime PAST = LocalDateTime.of(2020, 1, 10, 14, 0);

	private static final LocalDateTime FUTURE = LocalDateTime.of(2999, 1, 10, 14, 0);

	private static final Reminders REMINDERS = new Reminders(true, false, true);

	@Mock
	private InterviewRepository interviewRepository;

	@Mock
	private JobRepository jobRepository;

	@Mock
	private DraftRepository draftRepository;

	@InjectMocks
	private InterviewService interviewService;

	@Test
	void findAllReturnsInterviewsOfJob() {
		given(jobRepository.existsById(1L)).willReturn(true);
		given(interviewRepository.findAllByJobIdOrderByInterviewAtAscIdAsc(1L))
				.willReturn(List.of(interview(5L, "전화 면접", PAST), interview(6L, "기술 면접", FUTURE)));

		assertThat(interviewService.findAll(1L)).extracting(InterviewResponse::id, InterviewResponse::title)
				.containsExactly(tuple(5L, "전화 면접"),
						tuple(6L, "기술 면접"));
	}

	@Test
	void findAllThrowsWhenJobIsMissing() {
		given(jobRepository.existsById(1L)).willReturn(false);

		assertThatExceptionOfType(ResourceNotFoundException.class).isThrownBy(() -> interviewService.findAll(1L))
				.withMessageContaining("공고(id: 1)");
	}

	@Test
	void findByIdThrowsWhenMissing() {
		given(interviewRepository.findById(5L)).willReturn(Optional.empty());

		assertThatExceptionOfType(ResourceNotFoundException.class).isThrownBy(() -> interviewService.findById(5L));
	}

	@Test
	void createSavesEveryFieldAndLeavesJobStatusAlone() {
		Job job = job(1L, ApplicationStatus.APPLIED);
		given(jobRepository.findById(1L)).willReturn(Optional.of(job));
		savesInterviews();

		InterviewResponse response = interviewService.create(new InterviewRequest(1L, InterviewType.TECHNICAL,
				" 기술 면접 2차 ", 2, 4, FUTURE, SEOUL, 90, InterviewFormat.VIDEO, " https://meet.example.com ", " 준비 ",
				List.of(new InterviewerDto(" 김서연 ", "개발 리드"), new InterviewerDto("장하늘", " ")), null, null, null, null,
				REMINDERS), null);

		assertThat(response).isEqualTo(new InterviewResponse(null, 1L, "Developer", "Acme", null, FUTURE, FUTURE, "Asia/Seoul", 90, "기술 면접 2차",
				InterviewType.TECHNICAL, 2, 4, InterviewFormat.VIDEO, "https://meet.example.com", "준비", null, null, null,
				List.of(new InterviewerDto("김서연", "개발 리드"), new InterviewerDto("장하늘", null)), REMINDERS));
		assertThat(job.getAppliedStatus()).isEqualTo(ApplicationStatus.APPLIED);
	}

	@Test
	void createThrowsWhenJobIsMissing() {
		given(jobRepository.findById(1L)).willReturn(Optional.empty());

		assertThatExceptionOfType(ResourceNotFoundException.class)
				.isThrownBy(() -> interviewService.create(request(1L, FUTURE, SEOUL), null));
		verify(interviewRepository, never()).saveAndFlush(any());
	}

	/** London and New York move their clocks in summer. */
	@ParameterizedTest
	@CsvSource({ "Asia/Singapore,2999-01-10T14:00,2999-01-10T15:00", "Europe/London,2027-01-10T14:00,2027-01-10T23:00",
			"Europe/London,2027-07-10T14:00,2027-07-10T22:00", "America/New_York,2027-01-10T14:00,2027-01-11T04:00",
			"America/New_York,2027-07-10T14:00,2027-07-11T03:00" })
	void storesLocalTimeAndReturnsTheTimeThatWasEntered(ZoneId zone, LocalDateTime entered, LocalDateTime local) {
		given(jobRepository.findById(1L)).willReturn(Optional.of(job(1L, ApplicationStatus.APPLIED)));
		savesInterviews();

		InterviewResponse response = interviewService.create(request(1L, entered, zone), null);

		assertThat(response.interviewAt()).isEqualTo(local);
		assertThat(response.enteredAt()).isEqualTo(entered);
		assertThat(response.timeZone()).isEqualTo(zone.getId());
	}

	@Test
	void updateReplacesEverythingWithTheJob() {
		Interview interview = interview(5L, "전화 면접", FUTURE);
		interview.setInterviewers(List.of(new Interviewer("김서연", null)));
		interview.setPlace("서울");
		interview.setReminders(REMINDERS);
		given(interviewRepository.findById(5L)).willReturn(Optional.of(interview));
		given(jobRepository.findById(2L)).willReturn(Optional.of(job(2L, ApplicationStatus.APPLIED)));
		savesInterviews();

		InterviewResponse response = interviewService.update(5L, request(2L, FUTURE.plusDays(1), SEOUL));

		assertThat(response).isEqualTo(new InterviewResponse(5L, 2L, "Developer", "Acme", null, FUTURE.plusDays(1), FUTURE.plusDays(1), "Asia/Seoul",
				60, "면접", InterviewType.TECHNICAL, null, null, InterviewFormat.PHONE, null, null, null, null, null,
				List.of(), Reminders.NONE));
	}

	@Test
	void keepsTheResultOfAPastInterview() {
		Job job = job(1L, ApplicationStatus.APPLIED);
		given(jobRepository.findById(1L)).willReturn(Optional.of(job));
		savesInterviews();

		InterviewResponse response = interviewService
				.create(withResult(PAST, InterviewResult.FAILED, LocalDate.of(2020, 1, 12), null), null);

		assertThat(response.result()).isEqualTo(InterviewResult.FAILED);
		assertThat(response.resultDate()).isEqualTo("2020-01-12");
		assertThat(response.review()).isEqualTo("후기");
		assertThat(job.getAppliedStatus()).isEqualTo(ApplicationStatus.APPLIED);
	}

	@Test
	void waitingHasNoResultDate() {
		given(jobRepository.findById(1L)).willReturn(Optional.of(job(1L, ApplicationStatus.APPLIED)));
		savesInterviews();

		assertThat(interviewService.create(withResult(PAST, null, LocalDate.of(2020, 1, 12), true), null).resultDate())
				.isNull();
	}

	@Test
	void anInterviewThatHasNotStartedHasNoResultButKeepsTheReview() {
		Job job = job(1L, ApplicationStatus.APPLIED);
		given(jobRepository.findById(1L)).willReturn(Optional.of(job));
		savesInterviews();

		InterviewResponse response = interviewService
				.create(withResult(FUTURE, InterviewResult.FAILED, LocalDate.of(2020, 1, 12), true), null);

		assertThat(response.result()).isNull();
		assertThat(response.resultDate()).isNull();
		assertThat(response.review()).isEqualTo("후기");
		assertThat(job.getAppliedStatus()).isEqualTo(ApplicationStatus.APPLIED);
	}

	@Test
	void rejectsTheJobWithTheInterviewWhenAsked() {
		Job job = job(1L, ApplicationStatus.APPLIED);
		given(jobRepository.findById(1L)).willReturn(Optional.of(job));
		savesInterviews();

		interviewService.create(withResult(PAST, InterviewResult.FAILED, null, true), null);

		assertThat(job.getAppliedStatus()).isEqualTo(ApplicationStatus.REJECTED);
		assertThat(job.getFirstResponseDate()).isEqualTo(LocalDate.now());
	}

	@Test
	void doesNotRejectTheJobForAPassedInterview() {
		Job job = job(1L, ApplicationStatus.INTERVIEWING);
		given(jobRepository.findById(1L)).willReturn(Optional.of(job));
		savesInterviews();

		interviewService.create(withResult(PAST, InterviewResult.PASSED, null, true), null);

		assertThat(job.getAppliedStatus()).isEqualTo(ApplicationStatus.INTERVIEWING);
	}

	@Test
	void updateThrowsWhenMissing() {
		given(interviewRepository.findById(5L)).willReturn(Optional.empty());

		assertThatExceptionOfType(ResourceNotFoundException.class)
				.isThrownBy(() -> interviewService.update(5L, request(1L, FUTURE, SEOUL)));
	}

	@Test
	void deleteRemovesInterview() {
		Interview interview = interview(5L, "면접", FUTURE);
		given(interviewRepository.findById(5L)).willReturn(Optional.of(interview));

		interviewService.delete(5L);

		verify(interviewRepository).delete(interview);
	}

	@Test
	void deleteThrowsWhenMissing() {
		given(interviewRepository.findById(5L)).willReturn(Optional.empty());

		assertThatExceptionOfType(ResourceNotFoundException.class).isThrownBy(() -> interviewService.delete(5L));
	}

	@Test
	void findsOverlapsButNotInterviewsThatOnlyTouch() {
		Interview endsAtTheStart = interview(5L, "끝나는 면접", FUTURE.minusMinutes(60));
		Interview endsLater = interview(6L, "긴 면접", FUTURE.minusMinutes(60));
		endsLater.setDurationMinutes(61);
		Interview same = interview(7L, "같은 시간", FUTURE);
		given(interviewRepository
				.findAllByInterviewAtAfterAndInterviewAtBeforeAndJobArchivedAtIsNullOrderByInterviewAtAscIdAsc(
						FUTURE.minusDays(1), FUTURE.plusMinutes(30)))
				.willReturn(List.of(endsAtTheStart, endsLater, same));

		InterviewOverlapsResponse response = interviewService
				.findOverlaps(new InterviewOverlapRequest(FUTURE.minusHours(1), ZoneId.of("Asia/Singapore"), 30, 7L));

		assertThat(response).isEqualTo(new InterviewOverlapsResponse(FUTURE, List.of(
				new InterviewOverlapsResponse.Overlap(6L, "Acme", "긴 면접", FUTURE.minusMinutes(60), 61))));
	}

	@Test
	void findUpcomingPutsTheStartOfTheDescriptionOnOneLine() {
		Interview withReminders = interview(6L, "면접", FUTURE);
		withReminders.setReminders(REMINDERS);
		Interview withDescription = interview(5L, "전화 면접", FUTURE);
		withDescription.getJob().setJobDescription("\n Tasks\n- " + "a".repeat(300));
		given(interviewRepository.findAllByInterviewAtGreaterThanEqualAndJobArchivedAtIsNullOrderByInterviewAtAscIdAsc(
				any(LocalDateTime.class))).willReturn(List.of(withDescription, withReminders));

		List<UpcomingInterviewResponse> upcoming = interviewService.findUpcoming();

		assertThat(upcoming.get(0).jobDescriptionStart()).startsWith("Tasks - aaa").hasSize(200);
		assertThat(upcoming.get(1))
				.isEqualTo(new UpcomingInterviewResponse(6L, FUTURE, "면접", 1L, "Developer", "Acme", null, REMINDERS));
	}

	@Test
	void exportsTheUpcomingInterviews() {
		Interview interview = interview(5L, "전화 면접", FUTURE);
		ReflectionTestUtils.setField(interview, "updatedAt", Instant.EPOCH);
		given(interviewRepository.findAllByInterviewAtGreaterThanEqualAndJobArchivedAtIsNullOrderByInterviewAtAscIdAsc(
				any(LocalDateTime.class))).willReturn(List.of(interview));

		assertThat(interviewService.exportUpcoming().text()).contains("SUMMARY:Acme · 전화 면접");
	}

	private void savesInterviews() {
		given(interviewRepository.saveAndFlush(any(Interview.class)))
				.willAnswer((invocation) -> invocation.getArgument(0));
	}

	private static InterviewRequest request(Long jobId, LocalDateTime enteredAt, ZoneId zone) {
		return new InterviewRequest(jobId, InterviewType.TECHNICAL, "면접", null, null, enteredAt, zone, 60,
				InterviewFormat.PHONE, " ", " ", null, null, null, " ", null, null);
	}

	private static InterviewRequest withResult(LocalDateTime time, InterviewResult result, LocalDate date,
			Boolean rejectJob) {
		return new InterviewRequest(1L, InterviewType.TECHNICAL, "면접", null, null, time, SEOUL, 60,
				InterviewFormat.PHONE, null, null, List.of(), result, date, "후기", rejectJob, null);
	}

	private static Job job(Long id, ApplicationStatus status) {
		Job job = new Job(new Company("Acme"), "Developer");
		job.setAppliedStatus(status);
		ReflectionTestUtils.setField(job, "id", id);
		return job;
	}

	private static Interview interview(Long id, String title, LocalDateTime time) {
		Interview interview = new Interview(job(1L, ApplicationStatus.INTERVIEWING), time, title);
		ReflectionTestUtils.setField(interview, "id", id);
		return interview;
	}
}
