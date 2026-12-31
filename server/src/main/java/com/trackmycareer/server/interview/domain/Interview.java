package com.trackmycareer.server.interview.domain;

import java.time.LocalDateTime;

import com.trackmycareer.server.job.domain.Job;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

@Entity
@Table(name = "interviews")
public class Interview {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "job_id", nullable = false)
	@OnDelete(action = OnDeleteAction.CASCADE)
	private Job job;

	@Column(nullable = false)
	private LocalDateTime interviewAt;

	@Column(length = 100)
	private String type;

	@Column(columnDefinition = "text")
	private String summary;

	protected Interview() {
		// Required by JPA
	}

	public Interview(Job job, LocalDateTime interviewAt) {
		this.job = job;
		this.interviewAt = interviewAt;
	}

	public Long getId() {
		return id;
	}

	public Job getJob() {
		return job;
	}

	public void setJob(Job job) {
		this.job = job;
	}

	public LocalDateTime getInterviewAt() {
		return interviewAt;
	}

	public void setInterviewAt(LocalDateTime interviewAt) {
		this.interviewAt = interviewAt;
	}

	public String getType() {
		return type;
	}

	public void setType(String type) {
		this.type = type;
	}

	public String getSummary() {
		return summary;
	}

	public void setSummary(String summary) {
		this.summary = summary;
	}
}
