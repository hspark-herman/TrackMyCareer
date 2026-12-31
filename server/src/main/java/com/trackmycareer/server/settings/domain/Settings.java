package com.trackmycareer.server.settings.domain;

import java.time.ZoneId;

import com.trackmycareer.server.interview.domain.Reminders;
import com.trackmycareer.server.job.domain.SalaryCurrency;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * The choices of the settings page, in at most one row. A new object has the defaults.
 */
@Entity
@Table(name = "settings")
public class Settings {

	public static final Long ID = 1L;

	@Id
	private Long id = ID;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private StartPage startPage = StartPage.DASHBOARD;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 10)
	private WeekStart weekStart = WeekStart.SUNDAY;

	/** Only what the form for a new interview starts with. Every stored time stays in the local zone. */
	@Column(nullable = false, length = 50)
	private String timeZone = "Asia/Seoul";

	/** What the form for a new job starts with, like the currency. */
	private String resumeVersion;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 3)
	private SalaryCurrency salaryCurrency = SalaryCurrency.KRW;

	/** How long a new interview takes. */
	@Column(nullable = false)
	private int interviewMinutes = 60;

	/** What a new interview starts with. */
	@Embedded
	private Reminders reminders = new Reminders(true, true, false);

	/** Whether the browser reminds of a saved job one day before its deadline. */
	@Column(nullable = false)
	private boolean remindDeadline = true;

	public Long getId() {
		return id;
	}

	public StartPage getStartPage() {
		return startPage;
	}

	public void setStartPage(StartPage startPage) {
		this.startPage = startPage;
	}

	public WeekStart getWeekStart() {
		return weekStart;
	}

	public void setWeekStart(WeekStart weekStart) {
		this.weekStart = weekStart;
	}

	public ZoneId getTimeZone() {
		return ZoneId.of(timeZone);
	}

	public void setTimeZone(ZoneId timeZone) {
		this.timeZone = timeZone.getId();
	}

	public String getResumeVersion() {
		return resumeVersion;
	}

	public void setResumeVersion(String resumeVersion) {
		this.resumeVersion = resumeVersion;
	}

	public SalaryCurrency getSalaryCurrency() {
		return salaryCurrency;
	}

	public void setSalaryCurrency(SalaryCurrency salaryCurrency) {
		this.salaryCurrency = salaryCurrency;
	}

	public int getInterviewMinutes() {
		return interviewMinutes;
	}

	public void setInterviewMinutes(int interviewMinutes) {
		this.interviewMinutes = interviewMinutes;
	}

	public Reminders getReminders() {
		return reminders;
	}

	public void setReminders(Reminders reminders) {
		this.reminders = reminders;
	}

	public boolean isRemindDeadline() {
		return remindDeadline;
	}

	public void setRemindDeadline(boolean remindDeadline) {
		this.remindDeadline = remindDeadline;
	}
}
