package com.trackmycareer.server.job.service;

import java.time.LocalDate;
import java.util.List;

import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.company.domain.Company;
import com.trackmycareer.server.company.dto.CompanyResponse;
import com.trackmycareer.server.company.repository.CompanyRepository;
import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.domain.Job;
import com.trackmycareer.server.job.dto.DuplicateJobResponse;
import com.trackmycareer.server.job.dto.JobRequest;
import com.trackmycareer.server.job.dto.JobResponse;
import com.trackmycareer.server.job.repository.JobRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class JobService {

	private final JobRepository jobRepository;

	private final CompanyRepository companyRepository;

	public JobResponse findById(Long id) {
		return toResponse(getJob(id));
	}

	public List<DuplicateJobResponse> findDuplicates(String url) {
		return jobRepository.findAllByJobUrlOrderByIdAsc(url.strip()).stream()
				.map((job) -> new DuplicateJobResponse(job.getId(), job.getJobTitle(),
						job.getCompany().getCompanyName(), job.getAppliedStatus()))
				.toList();
	}

	@Transactional
	public JobResponse create(JobRequest request) {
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
	public void delete(Long id) {
		// The database also deletes the job's interviews and notes.
		jobRepository.delete(getJob(id));
	}

	private JobResponse save(Job job, JobRequest request) {
		job.setJobDescription(request.jobDescription());
		job.setJobUrl(request.jobUrl());
		job.setAppliedStatus((request.appliedStatus() != null) ? request.appliedStatus() : ApplicationStatus.SAVED);
		job.setAppliedDate(request.appliedDate());
		job.setDeadline(request.deadline());
		job.setCoverLetter(request.coverLetter());
		job.setResumeVersion(request.resumeVersion());
		job.setSource(request.source());
		job.setLocation(request.location());
		job.setWorkType(request.workType());
		job.setSalaryRange(request.salaryRange());
		// Flush so that the response has the new updatedAt.
		return toResponse(jobRepository.saveAndFlush(job));
	}

	private Job getJob(Long id) {
		return jobRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("Job " + id + " was not found"));
	}

	private Company getCompany(Long id) {
		return companyRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("Company " + id + " was not found"));
	}

	private JobResponse toResponse(Job job) {
		Company company = job.getCompany();
		return new JobResponse(job.getId(),
				new CompanyResponse(company.getId(), company.getCompanyName(), company.getAbout()), job.getJobTitle(),
				job.getJobDescription(), job.getJobUrl(), job.getAppliedStatus(), job.getAppliedDate(),
				job.getDeadline(), job.getCoverLetter(), job.getResumeVersion(), job.getSource(), job.getLocation(),
				job.getWorkType(), job.getSalaryRange(), job.isExpired(LocalDate.now()), job.getCreatedAt(),
				job.getUpdatedAt());
	}
}
