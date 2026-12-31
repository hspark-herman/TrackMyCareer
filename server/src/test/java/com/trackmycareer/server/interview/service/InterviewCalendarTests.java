package com.trackmycareer.server.interview.service;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

import com.trackmycareer.server.company.domain.Company;
import com.trackmycareer.server.interview.domain.Interview;
import com.trackmycareer.server.interview.domain.Reminders;
import com.trackmycareer.server.interview.dto.CalendarFile;
import com.trackmycareer.server.job.domain.Job;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;

class InterviewCalendarTests {

	private static final Instant NOW = Instant.parse("2026-12-30T01:00:00Z");

	private Interview interview;

	@BeforeEach
	void createInterview() {
		interview = new Interview(new Job(new Company("도담페이"), "백엔드 개발자"), LocalDateTime.of(2027, 1, 1, 8, 30), "기술 면접");
		ReflectionTestUtils.setField(interview, "id", 5L);
		ReflectionTestUtils.setField(interview, "updatedAt", Instant.parse("2026-12-29T00:01:30Z"));
	}

	@Test
	void writesTheTimeInUtcAndOnlyTheChosenReminders() {
		interview.setPlace("서울 성수");
		interview.setPrepNote("비공개 메모");
		interview.setDurationMinutes(90);
		interview.setReminders(new Reminders(true, false, true));

		CalendarFile file = InterviewCalendar.write(List.of(interview), NOW);

		assertThat(file.eventCount()).isEqualTo(1);
		assertThat(file.text()).isEqualTo("""
				BEGIN:VCALENDAR
				VERSION:2.0
				PRODID:-//Track My Career//Interviews//KO
				CALSCALE:GREGORIAN
				BEGIN:VEVENT
				UID:interview-5@track-my-career
				DTSTAMP:20261230T010000Z
				LAST-MODIFIED:20261229T000130Z
				SEQUENCE:29975041
				DTSTART:20261231T233000Z
				DTEND:20270101T010000Z
				SUMMARY:도담페이 · 기술 면접
				LOCATION:서울 성수
				BEGIN:VALARM
				ACTION:DISPLAY
				DESCRIPTION:도담페이 · 기술 면접
				TRIGGER:-PT24H
				END:VALARM
				BEGIN:VALARM
				ACTION:DISPLAY
				DESCRIPTION:도담페이 · 기술 면접
				TRIGGER:-PT10M
				END:VALARM
				END:VEVENT
				END:VCALENDAR
				""".replace("\n", "\r\n"));
	}

	@Test
	void leavesOutAMissingPlace() {
		assertThat(InterviewCalendar.write(List.of(interview), NOW).text()).doesNotContain("LOCATION", "VALARM");
	}

	/** Otherwise a title could end its line and add lines of its own. */
	@Test
	void escapesText() {
		interview.setTitle("1차; A, B \\ C\r\nEND:VEVENT\nX\rY\u0000");

		assertThat(InterviewCalendar.write(List.of(interview), NOW).text())
				.contains("SUMMARY:도담페이 · 1차\\; A\\, B \\\\ C\\nEND:VEVENT\\nX\\nY\r\n");
	}

	@Test
	void foldsLongLinesBetweenCharacters() {
		String place = "https://example.com/" + "가나다😀".repeat(40);
		interview.setPlace(place);

		String text = InterviewCalendar.write(List.of(interview), NOW).text();

		assertThat(text.split("\r\n")).allSatisfy((line) -> {
			assertThat(line.getBytes(StandardCharsets.UTF_8)).hasSizeLessThanOrEqualTo(75);
			assertThat(line).doesNotContain("\uFFFD");
			assertThat(Character.isHighSurrogate(line.charAt(line.length() - 1))).isFalse();
		});
		assertThat(text.replace("\r\n ", "")).contains("LOCATION:" + place + "\r\n");
	}
}
