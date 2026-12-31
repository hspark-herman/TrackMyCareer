package com.trackmycareer.server.interview.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.draft.domain.DraftKind;
import com.trackmycareer.server.draft.repository.DraftRepository;
import com.trackmycareer.server.interview.domain.Interview;
import com.trackmycareer.server.interview.domain.InterviewResult;
import com.trackmycareer.server.interview.domain.Interviewer;
import com.trackmycareer.server.interview.dto.CalendarFile;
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

	private final DraftRepository draftRepository;

	/**
	 * Finds the interviews of every job that is not archived, earliest first.
	 */
	public List<InterviewResponse> findAll() {
		return interviewRepository.findAllByJobArchivedAtIsNullOrderByInterviewAtAscIdAsc().stream()
				.map(this::toResponse).toList();
	}

	/**
	 * Finds the interviews of a company, except those of archived jobs, earliest first.
	 */
	public List<InterviewResponse> findAllOfCompany(Long companyId) {
		return interviewRepository.findAllByJobCompanyIdAndJobArchivedAtIsNullOrderByInterviewAtAscIdAsc(companyId)
				.stream().map(this::toResponse).toList();
	}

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
		return getUpcoming().stream().map(this::toUpcoming).toList();
	}

	/**
	 * Writes the upcoming interviews as a file for calendar apps.
	 */
	public CalendarFile exportUpcoming() {
		return InterviewCalendar.write(getUpcoming(), Instant.now());
	}

	public InterviewResponse findById(Long id) {
		return toResponse(getInterview(id));
	}

	/**
	 * Finds the interviews at the same time as a planned one. This only warns, so saving does not check it.
	 */
	public InterviewOverlapsResponse findOverlaps(InterviewOverlapRequest request) {
		LocalDateTime start = Interview.toLocalTime(request.enteredAt(), request.timeZone());
		LocalDateTime end = start.plusMinutes(request.durationMinutes());
		List<InterviewOverlapsResponse.Overlap> overlaps = interviewRepository
				.findAllByInterviewAtAfterAndInterviewAtBeforeAndJobArchivedAtIsNullOrderByInterviewAtAscIdAsc(
						start.minusMinutes(InterviewRequest.MAX_DURATION), end)
				.stream()
				.filter((other) -> !other.getId().equals(request.excludeId()) && other.getEndsAt().isAfter(start))
				.map((other) -> new InterviewOverlapsResponse.Overlap(other.getId(),
						other.getJob().getCompany().getCompanyName(), other.getTitle(), other.getInterviewAt(),
						other.getDurationMinutes()))
				.toList();
		return new InterviewOverlapsResponse(start, overlaps);
	}

	/**
	 * Saves a new interview.
	 *
	 * @param draftId the draft that becomes this interview and is removed, or null
	 */
	@Transactional
	public InterviewResponse create(InterviewRequest request, Long draftId) {
		if (draftId != null) {
			draftRepository.deleteByIdAndKind(draftId, DraftKind.INTERVIEW);
		}
		Job job = getJob(request.jobId());
		return save(new Interview(job, request.enteredAt(), request.title()), request);
	}

	@Transactional
	public InterviewResponse update(Long id, InterviewRequest request) {
		Interview interview = getInterview(id);
		interview.setJob(getJob(request.jobId()));
		interview.setTitle(request.title());
		return save(interview, request);
	}

	@Transactional
	public void delete(Long id) {
		interviewRepository.delete(getInterview(id));
	}

	private InterviewResponse save(Interview interview, InterviewRequest request) {
		interview.schedule(request.enteredAt(), request.timeZone());
		interview.setDurationMinutes(request.durationMinutes());
		interview.setType(request.type());
		interview.setStage(request.stage());
		interview.setStageTotal(request.stageTotal());
		interview.setFormat(request.format());
		interview.setPlace(request.place());
		interview.setPrepNote(request.prepNote());
		interview.setReview(request.review());
		interview.setReminders(request.reminders());
		interview.setInterviewers(
				request.interviewers().stream().map((dto) -> new Interviewer(dto.name(), dto.role())).toList());
		// An interview that was moved to a later day has no result yet.
		InterviewResult result = interview.isUpcoming(LocalDateTime.now()) ? null : request.result();
		interview.recordResult(result, request.resultDate());
		if (result == InterviewResult.FAILED && request.rejectJob()) {
			interview.getJob().changeStatus(ApplicationStatus.REJECTED, LocalDate.now());
		}
		return toResponse(interviewRepository.saveAndFlush(interview));
	}

	private List<Interview> getUpcoming() {
		return interviewRepository
				.findAllByInterviewAtGreaterThanEqualAndJobArchivedAtIsNullOrderByInterviewAtAscIdAsc(
						LocalDateTime.now());
	}

	private Job getJob(Long id) {
		return jobRepository.findById(id).orElseThrow(() -> jobNotFound(id));
	}

	private Interview getInterview(Long id) {
		return interviewRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("면접(id: " + id + ")을 찾을 수 없습니다."));
	}

	private static ResourceNotFoundException jobNotFound(Long jobId) {
		return new ResourceNotFoundException("공고(id: " + jobId + ")를 찾을 수 없습니다.");
	}

	private InterviewResponse toResponse(Interview interview) {
		Job job = interview.getJob();
		return new InterviewResponse(interview.getId(), job.getId(), job.getJobTitle(),
				job.getCompany().getCompanyName(), job.getTeam(), interview.getInterviewAt(), interview.getEnteredAt(),
				interview.getTimeZone(), interview.getDurationMinutes(), interview.getTitle(), interview.getType(), interview.getStage(), interview.getStageTotal(), interview.getFormat(),
				interview.getPlace(), interview.getPrepNote(), interview.getReview(), interview.getResult(),
				interview.getResultDate(), interview.getInterviewers().stream()
						.map((interviewer) -> new InterviewerDto(interviewer.getName(), interviewer.getRole())).toList(),
				interview.getReminders());
	}

	private UpcomingInterviewResponse toUpcoming(Interview interview) {
		Job job = interview.getJob();
		return new UpcomingInterviewResponse(interview.getId(), interview.getInterviewAt(), interview.getTitle(),
				job.getId(), job.getJobTitle(), job.getCompany().getCompanyName(), startOf(job.getJobDescription()),
				interview.getReminders());
	}

	private static String startOf(String text) {
		if (text == null || text.isBlank()) {
			return null;
		}
		String line = text.strip().replaceAll("\\s+", " ");
		return (line.length() <= DESCRIPTION_LENGTH) ? line : line.substring(0, DESCRIPTION_LENGTH);
	}
}
