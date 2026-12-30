package com.trackmycareer.server.interview.service;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.company.domain.Company;
import com.trackmycareer.server.interview.domain.Interview;
import com.trackmycareer.server.interview.dto.InterviewCreateRequest;
import com.trackmycareer.server.interview.dto.InterviewResponse;
import com.trackmycareer.server.interview.dto.InterviewUpdateRequest;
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

	private static final LocalDate DAY = LocalDate.of(2027, 1, 10);

	@Mock
	private InterviewRepository interviewRepository;

	@Mock
	private JobRepository jobRepository;

	@InjectMocks
	private InterviewService interviewService;

	@Test
	void findAllReturnsInterviewsOfJob() {
		given(jobRepository.existsById(1L)).willReturn(true);
		given(interviewRepository.findAllByJobIdOrderByDateAscIdAsc(1L))
				.willReturn(List.of(interview(5L, "phone"), interview(6L, null)));

		assertThat(interviewService.findAll(1L)).containsExactly(new InterviewResponse(5L, 1L, DAY, "phone"),
				new InterviewResponse(6L, 1L, DAY, null));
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

		assertThat(interviewService.findById(5L)).isEqualTo(new InterviewResponse(5L, 1L, DAY, "phone"));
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

		InterviewResponse response = interviewService.create(new InterviewCreateRequest(1L, DAY, " final "));

		assertThat(response).isEqualTo(new InterviewResponse(null, 1L, DAY, "final"));
		assertThat(job.getAppliedStatus()).isEqualTo(ApplicationStatus.SAVED);
	}

	@Test
	void createThrowsWhenJobIsMissing() {
		given(jobRepository.findById(1L)).willReturn(Optional.empty());

		assertThatExceptionOfType(ResourceNotFoundException.class)
				.isThrownBy(() -> interviewService.create(new InterviewCreateRequest(1L, DAY, null)));
		verify(interviewRepository, never()).saveAndFlush(any());
	}

	@Test
	void updateReplacesDateAndType() {
		Interview interview = interview(5L, "phone");
		given(interviewRepository.findById(5L)).willReturn(Optional.of(interview));
		given(interviewRepository.saveAndFlush(interview)).willReturn(interview);

		assertThat(interviewService.update(5L, new InterviewUpdateRequest(DAY.plusDays(1), "  ")))
				.isEqualTo(new InterviewResponse(5L, 1L, DAY.plusDays(1), null));
	}

	@Test
	void updateThrowsWhenMissing() {
		given(interviewRepository.findById(5L)).willReturn(Optional.empty());

		assertThatExceptionOfType(ResourceNotFoundException.class)
				.isThrownBy(() -> interviewService.update(5L, new InterviewUpdateRequest(DAY, null)));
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

	private static Job job() {
		Job job = new Job(new Company("Acme"), "Developer");
		ReflectionTestUtils.setField(job, "id", 1L);
		return job;
	}

	private static Interview interview(Long id, String type) {
		Interview interview = new Interview(job(), DAY);
		interview.setType(type);
		ReflectionTestUtils.setField(interview, "id", id);
		return interview;
	}
}
