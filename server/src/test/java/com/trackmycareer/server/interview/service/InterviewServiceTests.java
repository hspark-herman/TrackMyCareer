package com.trackmycareer.server.interview.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.company.domain.Company;
import com.trackmycareer.server.interview.domain.Interview;
import com.trackmycareer.server.interview.dto.InterviewCreateRequest;
import com.trackmycareer.server.interview.dto.InterviewResponse;
import com.trackmycareer.server.interview.dto.InterviewUpdateRequest;
import com.trackmycareer.server.interview.dto.UpcomingInterviewResponse;
import com.trackmycareer.server.interview.repository.InterviewRepository;
import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.domain.Job;
import com.trackmycareer.server.job.repository.JobRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class InterviewServiceTests {

	private static final LocalDateTime TIME = LocalDateTime.of(2027, 1, 10, 14, 0);

	@Mock
	private InterviewRepository interviewRepository;

	@Mock
	private JobRepository jobRepository;

	@InjectMocks
	private InterviewService interviewService;

	@Test
	void findAllReturnsInterviewsOfJob() {
		given(jobRepository.existsById(1L)).willReturn(true);
		given(interviewRepository.findAllByJobIdOrderByInterviewAtAscIdAsc(1L))
				.willReturn(List.of(interview(5L, "phone"), interview(6L, null)));

		assertThat(interviewService.findAll(1L)).containsExactly(new InterviewResponse(5L, 1L, TIME, "phone", null),
				new InterviewResponse(6L, 1L, TIME, null, null));
	}

	@Test
	void findAllThrowsWhenJobIsMissing() {
		given(jobRepository.existsById(1L)).willReturn(false);

		assertThatExceptionOfType(ResourceNotFoundException.class).isThrownBy(() -> interviewService.findAll(1L))
				.withMessageContaining("공고(id: 1)");
	}

	@Test
	void findByIdReturnsInterview() {
		given(interviewRepository.findById(5L)).willReturn(Optional.of(interview(5L, "phone")));

		assertThat(interviewService.findById(5L)).isEqualTo(new InterviewResponse(5L, 1L, TIME, "phone", null));
	}

	@Test
	void findByIdThrowsWhenMissing() {
		given(interviewRepository.findById(5L)).willReturn(Optional.empty());

		assertThatExceptionOfType(ResourceNotFoundException.class).isThrownBy(() -> interviewService.findById(5L));
	}

	@Test
	void createSavesInterviewAndLeavesJobStatusAlone() {
		Job job = job();
		given(jobRepository.findById(1L)).willReturn(Optional.of(job));
		given(interviewRepository.saveAndFlush(any(Interview.class)))
				.willAnswer((invocation) -> invocation.getArgument(0));

		InterviewResponse response = interviewService.create(new InterviewCreateRequest(1L, TIME, " final ", " with the CTO "));

		assertThat(response).isEqualTo(new InterviewResponse(null, 1L, TIME, "final", "with the CTO"));
		assertThat(job.getAppliedStatus()).isEqualTo(ApplicationStatus.SAVED);
	}

	@Test
	void createThrowsWhenJobIsMissing() {
		given(jobRepository.findById(1L)).willReturn(Optional.empty());

		assertThatExceptionOfType(ResourceNotFoundException.class)
				.isThrownBy(() -> interviewService.create(new InterviewCreateRequest(1L, TIME, null, null)));
		verify(interviewRepository, never()).saveAndFlush(any());
	}

	@Test
	void updateReplacesTimeTypeAndSummary() {
		Interview interview = interview(5L, "phone");
		given(interviewRepository.findById(5L)).willReturn(Optional.of(interview));
		given(interviewRepository.saveAndFlush(interview)).willReturn(interview);

		assertThat(interviewService.update(5L, new InterviewUpdateRequest(TIME.plusDays(1), "  ", "  ")))
				.isEqualTo(new InterviewResponse(5L, 1L, TIME.plusDays(1), null, null));
	}

	@Test
	void updateThrowsWhenMissing() {
		given(interviewRepository.findById(5L)).willReturn(Optional.empty());

		assertThatExceptionOfType(ResourceNotFoundException.class)
				.isThrownBy(() -> interviewService.update(5L, new InterviewUpdateRequest(TIME, null, null)));
	}

	@Test
	void deleteRemovesInterview() {
		Interview interview = interview(5L, null);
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
	void findUpcomingPutsTheStartOfTheDescriptionOnOneLine() {
		Interview withDescription = interview(5L, "phone");
		withDescription.getJob().setJobDescription("\n Tasks\n- " + "a".repeat(300));
		given(interviewRepository.findAllByInterviewAtGreaterThanEqualAndJobArchivedAtIsNullOrderByInterviewAtAscIdAsc(
				any(LocalDateTime.class))).willReturn(List.of(withDescription, interview(6L, null)));

		List<UpcomingInterviewResponse> upcoming = interviewService.findUpcoming();

		assertThat(upcoming.get(0).jobDescriptionStart()).startsWith("Tasks - aaa").hasSize(200);
		assertThat(upcoming.get(1))
				.isEqualTo(new UpcomingInterviewResponse(6L, TIME, null, 1L, "Developer", "Acme", null));
	}

	private static Job job() {
		Job job = new Job(new Company("Acme"), "Developer");
		ReflectionTestUtils.setField(job, "id", 1L);
		return job;
	}

	private static Interview interview(Long id, String type) {
		Interview interview = new Interview(job(), TIME);
		interview.setType(type);
		ReflectionTestUtils.setField(interview, "id", id);
		return interview;
	}
}
