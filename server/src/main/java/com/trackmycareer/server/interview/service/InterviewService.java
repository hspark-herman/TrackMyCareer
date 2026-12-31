package com.trackmycareer.server.interview.service;

import java.time.LocalDateTime;
import java.util.List;

import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.interview.domain.Interview;
import com.trackmycareer.server.interview.dto.InterviewCreateRequest;
import com.trackmycareer.server.interview.dto.InterviewResponse;
import com.trackmycareer.server.interview.dto.InterviewUpdateRequest;
import com.trackmycareer.server.interview.dto.UpcomingInterviewResponse;
import com.trackmycareer.server.interview.repository.InterviewRepository;
import com.trackmycareer.server.job.domain.Job;
import com.trackmycareer.server.job.repository.JobRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class InterviewService {

	private static final int DESCRIPTION_LENGTH = 200;

	private final InterviewRepository interviewRepository;

	private final JobRepository jobRepository;

	public List<InterviewResponse> findAll(Long jobId) {
		if (!jobRepository.existsById(jobId)) {
			throw jobNotFound(jobId);
		}
		return interviewRepository.findAllByJobIdOrderByInterviewAtAscIdAsc(jobId).stream().map(this::toResponse)
				.toList();
	}

	/**
	 * Finds the interviews whose date and time have not passed, nearest first.
	 */
	public List<UpcomingInterviewResponse> findUpcoming() {
		return interviewRepository
				.findAllByInterviewAtGreaterThanEqualAndJobArchivedAtIsNullOrderByInterviewAtAscIdAsc(
						LocalDateTime.now())
				.stream().map(this::toUpcoming).toList();
	}

	public InterviewResponse findById(Long id) {
		return toResponse(getInterview(id));
	}

	@Transactional
	public InterviewResponse create(InterviewCreateRequest request) {
		Job job = jobRepository.findById(request.jobId()).orElseThrow(() -> jobNotFound(request.jobId()));
		Interview interview = new Interview(job, request.interviewAt());
		interview.setType(request.type());
		interview.setSummary(request.summary());
		return toResponse(interviewRepository.saveAndFlush(interview));
	}

	@Transactional
	public InterviewResponse update(Long id, InterviewUpdateRequest request) {
		Interview interview = getInterview(id);
		interview.setInterviewAt(request.interviewAt());
		interview.setType(request.type());
		interview.setSummary(request.summary());
		return toResponse(interviewRepository.saveAndFlush(interview));
	}

	@Transactional
	public void delete(Long id) {
		interviewRepository.delete(getInterview(id));
	}

	private Interview getInterview(Long id) {
		return interviewRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("면접(id: " + id + ")을 찾을 수 없습니다."));
	}

	private static ResourceNotFoundException jobNotFound(Long jobId) {
		return new ResourceNotFoundException("공고(id: " + jobId + ")를 찾을 수 없습니다.");
	}

	private InterviewResponse toResponse(Interview interview) {
		return new InterviewResponse(interview.getId(), interview.getJob().getId(), interview.getInterviewAt(),
				interview.getType(), interview.getSummary());
	}

	private UpcomingInterviewResponse toUpcoming(Interview interview) {
		Job job = interview.getJob();
		return new UpcomingInterviewResponse(interview.getId(), interview.getInterviewAt(), interview.getType(),
				job.getId(), job.getJobTitle(), job.getCompany().getCompanyName(), startOf(job.getJobDescription()));
	}

	private static String startOf(String text) {
		if (text == null || text.isBlank()) {
			return null;
		}
		String line = text.strip().replaceAll("\\s+", " ");
		return (line.length() <= DESCRIPTION_LENGTH) ? line : line.substring(0, DESCRIPTION_LENGTH);
	}
}
