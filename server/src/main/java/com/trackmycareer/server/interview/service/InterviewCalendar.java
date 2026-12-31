package com.trackmycareer.server.interview.service;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;

import com.trackmycareer.server.interview.domain.Interview;
import com.trackmycareer.server.interview.domain.Reminders;
import com.trackmycareer.server.interview.dto.CalendarFile;

/**
 * Writes interviews as an iCalendar file (RFC 5545), which calendar apps import. Notes stay out of it, because calendars
 * are often shared.
 */
final class InterviewCalendar {

	private static final DateTimeFormatter UTC = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'")
			.withZone(ZoneOffset.UTC);

	private static final int MAX_LINE_BYTES = 75;

	private final StringBuilder text = new StringBuilder();

	private InterviewCalendar() {
	}

	static CalendarFile write(List<Interview> interviews, Instant now) {
		InterviewCalendar calendar = new InterviewCalendar();
		calendar.line("BEGIN:VCALENDAR");
		calendar.line("VERSION:2.0");
		calendar.line("PRODID:-//Track My Career//Interviews//KO");
		calendar.line("CALSCALE:GREGORIAN");
		interviews.forEach((interview) -> calendar.event(interview, now));
		calendar.line("END:VCALENDAR");
		return new CalendarFile(calendar.text.toString(), interviews.size());
	}

	private void event(Interview interview, Instant now) {
		String summary = escape(interview.getJob().getCompany().getCompanyName() + " · " + interview.getTitle());
		Instant updatedAt = interview.getUpdatedAt();
		line("BEGIN:VEVENT");
		// Importing the file again changes the event instead of adding another one. Some apps need a higher sequence for that.
		line("UID:interview-" + interview.getId() + "@track-my-career");
		line("DTSTAMP:" + UTC.format(now));
		line("LAST-MODIFIED:" + UTC.format(updatedAt));
		line("SEQUENCE:" + updatedAt.getEpochSecond() / 60);
		line("DTSTART:" + toUtc(interview.getInterviewAt()));
		line("DTEND:" + toUtc(interview.getEndsAt()));
		line("SUMMARY:" + summary);
		if (interview.getPlace() != null) {
			line("LOCATION:" + escape(interview.getPlace()));
		}
		Reminders reminders = interview.getReminders();
		alarm(reminders.before24h(), "PT24H", summary);
		alarm(reminders.before1h(), "PT1H", summary);
		alarm(reminders.before10m(), "PT10M", summary);
		line("END:VEVENT");
	}

	private void alarm(boolean isChosen, String before, String summary) {
		if (!isChosen) {
			return;
		}
		line("BEGIN:VALARM");
		line("ACTION:DISPLAY");
		line("DESCRIPTION:" + summary);
		line("TRIGGER:-" + before);
		line("END:VALARM");
	}

	/**
	 * Adds a line, folded to the length that the format allows. A character is never split.
	 */
	private void line(String content) {
		int length = 0;
		for (int codePoint : content.codePoints().toArray()) {
			int bytes = (codePoint < 0x80) ? 1 : (codePoint < 0x800) ? 2 : (codePoint < 0x10000) ? 3 : 4;
			if (length + bytes > MAX_LINE_BYTES) {
				text.append("\r\n ");
				length = 1;
			}
			text.appendCodePoint(codePoint);
			length += bytes;
		}
		text.append("\r\n");
	}

	private static String toUtc(LocalDateTime localTime) {
		return UTC.format(localTime.atZone(Interview.LOCAL_ZONE));
	}

	private static String escape(String value) {
		return value.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replaceAll("\\r\\n|\\r|\\n", "\\\\n")
				.replaceAll("\\p{Cntrl}", "");
	}
}
