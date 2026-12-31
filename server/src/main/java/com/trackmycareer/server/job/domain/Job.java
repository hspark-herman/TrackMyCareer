package com.trackmycareer.server.job.domain;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.EnumSet;
import java.util.Set;

import com.trackmycareer.server.company.domain.Company;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "jobs")
public class Job {

	/**
	 * What a company can answer to an application.
	 */
	private static final Set<ApplicationStatus> ANSWERS = EnumSet.of(ApplicationStatus.INTERVIEWING,
			ApplicationStatus.OFFER, ApplicationStatus.REJECTED);

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "company_id", nullable = false)
	private Company company;

	@Column(nullable = false)
	private String jobTitle;

	private String team;

	@Column(columnDefinition = "text")
	private String jobDescription;

	@Column(columnDefinition = "text")
	private String jobUrl;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private ApplicationStatus appliedStatus = ApplicationStatus.SAVED;

	private LocalDate appliedDate;

	private LocalDate firstResponseDate;

	private LocalDateTime deadline;

	@Column(columnDefinition = "text")
	private String coverLetter;

	private String resumeVersion;

	private String source;

	private String location;

	@Enumerated(EnumType.STRING)
	@Column(length = 20)
	private WorkType workType;

	@Enumerated(EnumType.STRING)
	@Column(length = 3)
	private SalaryCurrency salaryCurrency;

	private Long salaryMin;

	private Long salaryMax;

	/** Free text from before the amounts above, kept until they replace it. */
	private String salaryRange;

	private Instant archivedAt;

	@CreationTimestamp
	@Column(nullable = false, updatable = false)
	private Instant createdAt;

	@UpdateTimestamp
	@Column(nullable = false)
	private Instant updatedAt;

	protected Job() {
		// Required by JPA
	}

	public Job(Company company, String jobTitle) {
		this.company = company;
		this.jobTitle = jobTitle;
	}

	public Long getId() {
		return id;
	}

	public Company getCompany() {
		return company;
	}

	public void setCompany(Company company) {
		this.company = company;
	}

	public String getJobTitle() {
		return jobTitle;
	}

	public void setJobTitle(String jobTitle) {
		this.jobTitle = jobTitle;
	}

	public String getTeam() {
		return team;
	}

	public void setTeam(String team) {
		this.team = team;
	}

	public String getJobDescription() {
		return jobDescription;
	}

	public void setJobDescription(String jobDescription) {
		this.jobDescription = jobDescription;
	}

	public String getJobUrl() {
		return jobUrl;
	}

	public void setJobUrl(String jobUrl) {
		this.jobUrl = jobUrl;
	}

	public ApplicationStatus getAppliedStatus() {
		return appliedStatus;
	}

	public void setAppliedStatus(ApplicationStatus appliedStatus) {
		this.appliedStatus = appliedStatus;
	}

	/**
	 * Moves the job to a status that was chosen now, and remembers the day of the first answer to the application.
	 */
	public void changeStatus(ApplicationStatus status, LocalDate today) {
		if (appliedStatus == ApplicationStatus.APPLIED && ANSWERS.contains(status) && firstResponseDate == null) {
			firstResponseDate = today;
		}
		appliedStatus = status;
	}

	public LocalDate getAppliedDate() {
		return appliedDate;
	}

	public void setAppliedDate(LocalDate appliedDate) {
		this.appliedDate = appliedDate;
	}

	public LocalDate getFirstResponseDate() {
		return firstResponseDate;
	}

	public void setFirstResponseDate(LocalDate firstResponseDate) {
		this.firstResponseDate = firstResponseDate;
	}

	public LocalDateTime getDeadline() {
		return deadline;
	}

	public void setDeadline(LocalDateTime deadline) {
		this.deadline = deadline;
	}

	public String getCoverLetter() {
		return coverLetter;
	}

	public void setCoverLetter(String coverLetter) {
		this.coverLetter = coverLetter;
	}

	public String getResumeVersion() {
		return resumeVersion;
	}

	public void setResumeVersion(String resumeVersion) {
		this.resumeVersion = resumeVersion;
	}

	public String getSource() {
		return source;
	}

	public void setSource(String source) {
		this.source = source;
	}

	public String getLocation() {
		return location;
	}

	public void setLocation(String location) {
		this.location = location;
	}

	public WorkType getWorkType() {
		return workType;
	}

	public void setWorkType(WorkType workType) {
		this.workType = workType;
	}

	public SalaryCurrency getSalaryCurrency() {
		return salaryCurrency;
	}

	public Long getSalaryMin() {
		return salaryMin;
	}

	public Long getSalaryMax() {
		return salaryMax;
	}

	/**
	 * Amounts are per year. Without any amount, there is no currency either.
	 */
	public void setSalary(SalaryCurrency currency, Long min, Long max) {
		salaryCurrency = (min != null || max != null) ? currency : null;
		salaryMin = min;
		salaryMax = max;
	}

	public String getSalaryRange() {
		return salaryRange;
	}

	public void setSalaryRange(String salaryRange) {
		this.salaryRange = salaryRange;
	}

	public Instant getArchivedAt() {
		return archivedAt;
	}

	/**
	 * Hides the job from the main views. Archiving again keeps the first time.
	 */
	public void archive(Instant time) {
		if (archivedAt == null) {
			archivedAt = time;
		}
	}

	public void unarchive() {
		archivedAt = null;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}

	/**
	 * A saved job expires once the minute of its deadline is over. This is derived, never stored.
	 */
	public boolean isExpired(LocalDateTime now) {
		return appliedStatus == ApplicationStatus.SAVED && deadline != null
				&& deadline.isBefore(now.truncatedTo(ChronoUnit.MINUTES));
	}
}
