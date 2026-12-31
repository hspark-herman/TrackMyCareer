package com.trackmycareer.server.interview.dto;

/**
 * An iCalendar file (.ics) with interviews.
 */
public record CalendarFile(String text, int eventCount) {
}
