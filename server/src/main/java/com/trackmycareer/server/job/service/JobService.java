package com.trackmycareer.server.job.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

import com.trackmycareer.server.common.PageResponse;
import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.company.domain.Company;
import com.trackmycareer.server.company.dto.CompanyResponse;
import com.trackmycareer.server.company.repository.CompanyRepository;
import com.trackmycareer.server.draft.domain.DraftKind;
import com.trackmycareer.server.draft.repository.DraftRepository;
import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.domain.Job;
import com.trackmycareer.server.job.dto.DuplicateJobResponse;
import com.trackmycareer.server.job.dto.JobArchiveRequest;
import com.trackmycareer.server.job.dto.JobOptionResponse;
import com.trackmycareer.server.job.dto.JobRequest;
import com.trackmycareer.server.job.dto.JobResponse;
import com.trackmycareer.server.job.dto.JobSearchRequest;
import com.trackmycareer.server.job.dto.JobStatusCountsResponse;
import com.trackmycareer.server.job.dto.JobStatusRequest;
import com.trackmycareer.server.job.dto.JobSummaryResponse;
import com.trackmycareer.server.job.repository.JobRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class JobService {

	private static final int UPCOMING_DAYS = 7;

	private final JobRepository jobRepository;

	private final CompanyRepository companyRepository;

	private final DraftRepository draftRepository;

	public JobResponse findById(Long id) {
		return toResponse(getJob(id));
	}

	public PageResponse<JobSummaryResponse> search(JobSearchRequest request) {
		PageRequest pageable = PageRequest.of(request.page(), request.size(), toSort(request.sort()));
		return PageResponse.from(jobRepository.search(toPattern(request.search()), request.status(),
				request.archived(), pageable).map(this::toSummary));
	}

	/**
	 * Counts the jobs matching the search text for every status, including statuses with no jobs. Archived jobs are
	 * counted only on their own.
	 */
	public JobStatusCountsResponse countByStatus(String search) {
		Map<ApplicationStatus, Long> counts = new EnumMap<>(ApplicationStatus.class);
		for (ApplicationStatus status : ApplicationStatus.values()) {
			counts.put(status, 0L);
		}
		String pattern = toPattern((search != null && !search.isBlank()) ? search.strip() : null);
		jobRepository.countByStatus(pattern).forEach((row) -> counts.put(row.getStatus(), row.getCount()));
		return new JobStatusCountsResponse(counts.values().stream().mapToLong(Long::longValue).sum(), counts,
				jobRepository.countArchived(pattern));
	}

	public List<DuplicateJobResponse> findDuplicates(String url) {
		return jobRepository.findAllByJobUrlOrderByIdAsc(url.strip()).stream()
				.map((job) -> new DuplicateJobResponse(job.getId(), job.getJobTitle(),
						job.getCompany().getCompanyName(), job.getAppliedStatus()))
				.toList();
	}

	/**
	 * Lists every job of a company, with the archived ones at the end.
	 */
	public List<JobSummaryResponse> findByCompany(Long companyId) {
		getCompany(companyId);
		return jobRepository.findAllOfCompany(companyId).stream().map(this::toSummary).toList();
	}

	/**
	 * Lists the jobs that are not archived, for choosing one.
	 */
	public List<JobOptionResponse> findOptions() {
		return jobRepository.findAllByArchivedAtIsNullOrderByCompanyCompanyNameAscJobTitleAscIdAsc().stream()
				.map((job) -> new JobOptionResponse(job.getId(), job.getJobTitle(), job.getCompany().getCompanyName(),
						job.getAppliedStatus()))
				.toList();
	}

	/**
	 * Finds saved jobs, except archived ones, whose deadline is between now and the end of the seventh
	 * day from today, nearest first.
	 */
	public List<JobSummaryResponse> findUpcomingDeadlines() {
		// Whole minutes, like Job.isExpired, so that a listed job is never expired.
		LocalDateTime now = LocalDateTime.now().truncatedTo(ChronoUnit.MINUTES);
		return jobRepository.findUpcomingDeadlines(now, now.toLocalDate().plusDays(UPCOMING_DAYS + 1).atStartOfDay())
				.stream().map(this::toSummary).toList();
	}

	/**
	 * Saves a new job.
	 *
	 * @param draftId the draft that becomes this job and is removed, or null
	 */
	@Transactional
	public JobResponse create(JobRequest request, Long draftId) {
		if (draftId != null) {
			draftRepository.deleteByIdAndKind(draftId, DraftKind.JOB);
		}
		return save(new Job(getCompany(request.companyId()), request.jobTitle()), request);
	}

	@Transactional
	public JobResponse update(Long id, JobRequest request) {
		Job job = getJob(id);
		job.setCompany(getCompany(request.companyId()));
		job.setJobTitle(request.jobTitle());
		return save(job, request);
	}

	@Transactional
	public JobResponse updateStatus(Long id, JobStatusRequest request) {
		Job job = getJob(id);
		job.setAppliedStatus(request.appliedStatus());
		job.setAppliedDate(request.appliedDate());
		job.setFirstResponseDate(request.firstResponseDate());
		return toResponse(jobRepository.saveAndFlush(job));
	}

	/**
	 * Hides the job from the main views. Nothing else about it changes.
	 */
	@Transactional
	public JobResponse archive(Long id, JobArchiveRequest request) {
		Job job = getJob(id);
		job.archive((request != null && request.archivedAt() != null) ? request.archivedAt() : Instant.now());
		return toResponse(jobRepository.saveAndFlush(job));
	}

	@Transactional
	public JobResponse unarchive(Long id) {
		Job job = getJob(id);
		job.unarchive();
		return toResponse(jobRepository.saveAndFlush(job));
	}

	@Transactional
	public void delete(Long id) {
		// The database also deletes the job's interviews and notes.
		jobRepository.delete(getJob(id));
	}

	private JobResponse save(Job job, JobRequest request) {
		job.setTeam(request.team());
		job.setJobDescription(request.jobDescription());
		job.setJobUrl(request.jobUrl());
		ApplicationStatus status = (request.appliedStatus() != null) ? request.appliedStatus() : ApplicationStatus.SAVED;
		boolean becomesApplied = status == ApplicationStatus.APPLIED && job.getAppliedStatus() != status;
		job.changeStatus(status, LocalDate.now());
		// Without a date, the job would be missing from the total of applied jobs.
		job.setAppliedDate((request.appliedDate() == null && becomesApplied) ? LocalDate.now() : request.appliedDate());
		job.setDeadline(request.deadline());
		job.setCoverLetter(request.coverLetter());
		job.setResumeVersion(request.resumeVersion());
		job.setSource(request.source());
		job.setLocation(request.location());
		job.setWorkType(request.workType());
		job.setSalary(request.salaryCurrency(), request.salaryMin(), request.salaryMax());
		// Flush so that the response has the new updatedAt.
		return toResponse(jobRepository.saveAndFlush(job));
	}

	private Job getJob(Long id) {
		return jobRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("공고(id: " + id + ")를 찾을 수 없습니다."));
	}

	private Company getCompany(Long id) {
		return companyRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("회사(id: " + id + ")를 찾을 수 없습니다."));
	}

	private static Sort toSort(String sort) {
		String[] parts = sort.split(",");
		Sort.Order order = new Sort.Order(Sort.Direction.fromString(parts[1]), parts[0]).nullsLast();
		// The id breaks ties so that pages never overlap.
		return Sort.by(order, Sort.Order.desc("id"));
	}

	private static String toPattern(String search) {
		if (search == null) {
			return "%";
		}
		return "%" + search.replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
	}

	private JobSummaryResponse toSummary(Job job) {
		Company company = job.getCompany();
		return new JobSummaryResponse(job.getId(), job.getJobTitle(), company.getId(), company.getCompanyName(),
				job.getAppliedStatus(), job.getAppliedDate(), job.getDeadline(), job.isExpired(LocalDateTime.now()),
				job.getLocation(), job.getWorkType(), job.getSource(), job.getSalaryCurrency(),
				job.getSalaryMin(), job.getSalaryMax(), job.getSalaryRange(), job.getArchivedAt());
	}

	private JobResponse toResponse(Job job) {
		Company company = job.getCompany();
		return new JobResponse(job.getId(),
				new CompanyResponse(company.getId(), company.getCompanyName(), company.getIndustry(), company.getAbout()),
				job.getJobTitle(), job.getTeam(), job.getJobDescription(), job.getJobUrl(), job.getAppliedStatus(),
				job.getAppliedDate(), job.getFirstResponseDate(), job.getDeadline(), job.getCoverLetter(), job.getResumeVersion(), job.getSource(), job.getLocation(),
				job.getWorkType(), job.getSalaryCurrency(), job.getSalaryMin(), job.getSalaryMax(), job.getSalaryRange(), job.isExpired(LocalDateTime.now()), job.getArchivedAt(),
				job.getCreatedAt(), job.getUpdatedAt());
	}
}
