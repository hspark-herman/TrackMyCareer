package com.trackmycareer.server.interview.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;

@Entity
@Table(name = "interviewers")
@Getter
public class Interviewer {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "interview_id", nullable = false)
	private Interview interview;

	@Column(nullable = false)
	private String name;

	@Column(length = 100)
	private String role;

	protected Interviewer() {
		// Required by JPA
	}

	public Interviewer(String name, String role) {
		this.name = name;
		this.role = role;
	}

	void joinInterview(Interview interview) {
		this.interview = interview;
	}
}
