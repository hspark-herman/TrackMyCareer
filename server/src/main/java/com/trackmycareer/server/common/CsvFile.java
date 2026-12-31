package com.trackmycareer.server.common;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * A table as a CSV file that Excel can open.
 */
public record CsvFile(int rowCount, String text) {

	/** Without it, Excel does not read the file as UTF-8. */
	private static final String BYTE_ORDER_MARK = "\uFEFF";

	private static final String LINE_END = "\r\n";

	private static final DateTimeFormatter DATE_TIME = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

	public static <T> CsvFile of(List<T> rows, List<Column<T>> columns) {
		Stream<List<?>> lines = Stream.concat(Stream.of(columns.stream().map(Column::title).toList()),
				rows.stream().map((row) -> columns.stream().map((column) -> toCell(column.value().apply(row))).toList()));
		return new CsvFile(rows.size(), lines
				.map((cells) -> cells.stream().map(String::valueOf).collect(Collectors.joining(",", "", LINE_END)))
				.collect(Collectors.joining("", BYTE_ORDER_MARK, "")));
	}

	private static String toCell(Object value) {
		return switch (value) {
			case null -> "";
			case Number number -> number.toString();
			case LocalDate date -> date.toString();
			case LocalDateTime time -> DATE_TIME.format(time);
			default -> quote(withoutFormula(value.toString()));
		};
	}

	/**
	 * Excel runs text that starts with one of these characters as a formula, even when it is quoted.
	 */
	private static String withoutFormula(String text) {
		String start = text.stripLeading();
		return (!start.isEmpty() && "=+-@".indexOf(start.charAt(0)) >= 0) ? "'" + text : text;
	}

	private static String quote(String text) {
		boolean isPlain = text.chars().noneMatch((character) -> ",\"\r\n".indexOf(character) >= 0);
		return isPlain ? text : "\"" + text.replace("\"", "\"\"") + "\"";
	}

	/**
	 * A column with the value that it shows of a row: a number, a date, text, or null.
	 */
	public record Column<T>(String title, Function<T, Object> value) {
	}
}
