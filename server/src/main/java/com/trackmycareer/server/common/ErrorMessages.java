package com.trackmycareer.server.common;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatusCode;
import org.springframework.util.ClassUtils;

/**
 * Korean texts for errors that have no message of their own.
 */
final class ErrorMessages {

	private static final int MAX_VALUE_LENGTH = 50;

	private ErrorMessages() {
	}

	static String title(HttpStatusCode status) {
		return switch (status.value()) {
			case 404 -> "찾을 수 없음";
			case 405 -> "지원하지 않는 요청 방식";
			case 409 -> "요청 충돌";
			case 415 -> "지원하지 않는 형식";
			default -> status.is5xxServerError() ? "서버 오류" : "잘못된 요청";
		};
	}

	/**
	 * Explains which values a field accepts when the given value cannot be converted to its type.
	 */
	static String unreadable(String field, Class<?> type, Object value) {
		if (type != null && type.isEnum() && value != null) {
			String allowed = Arrays.stream(type.getEnumConstants()).map(Object::toString)
					.collect(Collectors.joining(", "));
			return "%s 값 '%s'은(는) 사용할 수 없습니다. 가능한 값: %s.".formatted(field, shorten(value.toString()), allowed);
		}
		if (type == LocalDate.class) {
			return field + "은(는) 2026-12-31 같은 날짜 형식이어야 합니다.";
		}
		if (type == LocalDateTime.class) {
			return field + "은(는) 2026-12-31T14:00 같은 날짜와 시간 형식이어야 합니다.";
		}
		if (type != null && Number.class.isAssignableFrom(ClassUtils.resolvePrimitiveIfNecessary(type))) {
			return field + "은(는) 숫자여야 합니다.";
		}
		return field + " 값의 형식이 올바르지 않습니다.";
	}

	private static String shorten(String value) {
		return (value.length() <= MAX_VALUE_LENGTH) ? value : value.substring(0, MAX_VALUE_LENGTH) + "...";
	}
}
