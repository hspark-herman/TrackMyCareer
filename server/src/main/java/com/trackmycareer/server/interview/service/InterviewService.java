package com.trackmycareer.server.interview.service;

import java.util.List;

import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.interview.domain.Interview;
import com.trackmycareer.server.interview.dto.InterviewCreateRequest;
import com.trackmycareer.server.interview.dto.InterviewResponse;
import com.trackmycareer.server.interview.dto.InterviewUpdateRequest;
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

	private final InterviewRepository interviewRepository;

	private final JobRepository jobRepository;

	public List<InterviewResponse> findAll(Long jobId) {
		if (!jobRepository.existsById(jobId)) {
			throw jobNotFound(jobId);
		}
		return interviewRepository.findAllByJobIdOrderByDateAscIdAsc(jobId).stream().map(this::toResponse).toList();
	}

	public InterviewResponse findById(Long id) {
		return toResponse(getInterview(id));
	}

	@Transactional
	public InterviewResponse create(InterviewCreateRequest request) {
		Job job = jobRepository.findById(request.jobId()).orElseThrow(() -> jobNotFound(request.jobId()));
		Interview interview = new Interview(job, request.date());
		interview.setType(request.type());
		return toResponse(interviewRepository.saveAndFlush(interview));
	}

	@Transactional
	public InterviewResponse update(Long id, InterviewUpdateRequest request) {
		Interview interview = getInterview(id);
		interview.setDate(request.date());
		interview.setType(request.type());
		return toResponse(interviewRepository.saveAndFlush(interview));
	}

	@Transactional
	public void delete(Long id) {
		interviewRepository.delete(getInterview(id));
	}

	private Interview getInterview(Long id) {
		return interviewRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("Interview " + id + " was not found"));
	}

	private static ResourceNotFoundException jobNotFound(Long jobId) {
		return new ResourceNotFoundException("Job " + jobId + " was not found");
	}

	private InterviewResponse toResponse(Interview interview) {
		return new InterviewResponse(interview.getId(), interview.getJob().getId(), interview.getDate(), interview.getType());
	}
}
