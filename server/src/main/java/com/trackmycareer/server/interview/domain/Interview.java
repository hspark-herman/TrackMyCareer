package com.trackmycareer.server.interview.domain;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;

import com.trackmycareer.server.job.domain.Job;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "interviews")
@Getter
@Setter
public class Interview {

	/** The zone of {@link #interviewAt}, whatever zone the time was entered in. */
	public static final ZoneId LOCAL_ZONE = ZoneId.of("Asia/Seoul");

	public static final int DEFAULT_DURATION = 60;

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Setter(AccessLevel.NONE)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "job_id", nullable = false)
	@OnDelete(action = OnDeleteAction.CASCADE)
	private Job job;

	@Column(nullable = false)
	@Setter(AccessLevel.NONE)
	private LocalDateTime interviewAt;

	@Column(nullable = false, length = 50)
	@Setter(AccessLevel.NONE)
	private String timeZone = LOCAL_ZONE.getId();

	@Column(nullable = false)
	private int durationMinutes = DEFAULT_DURATION;

	@Column(nullable = false)
	private String title;

	/** Empty only for interviews from before there was a fixed list, like the format. */
	@Enumerated(EnumType.STRING)
	@Column(length = 20)
	private InterviewType type;

	private Integer stage;

	private Integer stageTotal;

	@Enumerated(EnumType.STRING)
	@Column(length = 20)
	private InterviewFormat format;

	/** A meeting link, a phone number, or an address, depending on the format. */
	@Column(columnDefinition = "text")
	private String place;

	@Column(columnDefinition = "text")
	private String prepNote;

	@Column(columnDefinition = "text")
	private String review;

	@Enumerated(EnumType.STRING)
	@Column(length = 10)
	@Setter(AccessLevel.NONE)
	private InterviewResult result;

	@Setter(AccessLevel.NONE)
	private LocalDate resultDate;

	@Embedded
	private Reminders reminders = Reminders.NONE;

	@OneToMany(mappedBy = "interview", cascade = CascadeType.ALL, orphanRemoval = true)
	@OrderBy("id")
	private List<Interviewer> interviewers = new ArrayList<>();

	@CreationTimestamp
	@Column(nullable = false, updatable = false)
	@Setter(AccessLevel.NONE)
	private Instant createdAt;

	@UpdateTimestamp
	@Column(nullable = false)
	@Setter(AccessLevel.NONE)
	private Instant updatedAt;

	protected Interview() {
		// Required by JPA
	}

	public Interview(Job job, LocalDateTime interviewAt, String title) {
		this.job = job;
		this.interviewAt = interviewAt;
		this.title = title;
	}

	/**
	 * Converts a time from a time zone to local time.
	 */
	public static LocalDateTime toLocalTime(LocalDateTime enteredAt, ZoneId zone) {
		return enteredAt.atZone(zone).withZoneSameInstant(LOCAL_ZONE).toLocalDateTime();
	}

	public void schedule(LocalDateTime enteredAt, ZoneId zone) {
		interviewAt = toLocalTime(enteredAt, zone);
		timeZone = zone.getId();
	}

	/**
	 * The time in the zone that it was entered in.
	 */
	public LocalDateTime getEnteredAt() {
		return interviewAt.atZone(LOCAL_ZONE).withZoneSameInstant(ZoneId.of(timeZone)).toLocalDateTime();
	}

	public LocalDateTime getEndsAt() {
		return interviewAt.plusMinutes(durationMinutes);
	}

	/**
	 * An interview is upcoming until it starts. This is derived, never stored.
	 */
	public boolean isUpcoming(LocalDateTime now) {
		return !interviewAt.isBefore(now);
	}

	/**
	 * Without a result, there is no date of the result either.
	 */
	public void recordResult(InterviewResult result, LocalDate date) {
		this.result = result;
		resultDate = (result != null) ? date : null;
	}

	/**
	 * Replaces the interviewers. The collection itself has to stay, because JPA watches it.
	 */
	public void setInterviewers(List<Interviewer> interviewers) {
		this.interviewers.clear();
		interviewers.forEach((interviewer) -> {
			interviewer.joinInterview(this);
			this.interviewers.add(interviewer);
		});
		// A change to the interviewers alone would not update the interview.
		updatedAt = Instant.now();
	}
}
