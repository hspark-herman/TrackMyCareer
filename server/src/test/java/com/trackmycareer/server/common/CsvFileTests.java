package com.trackmycareer.server.common;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

class CsvFileTests {

	@Test
	void writesTheTitlesAndOneLineForEachRow() {
		CsvFile file = CsvFile.of(List.of("가", "나"), List.of(new CsvFile.Column<>("이름", (name) -> name),
				new CsvFile.Column<>("길이", String::length)));

		// Excel reads the file as UTF-8 only with the byte order mark.
		assertThat(file.text()).isEqualTo("\uFEFF이름,길이\r\n가,1\r\n나,1\r\n");
		assertThat(file.rowCount()).isEqualTo(2);
	}

	@Test
	void quotesTextThatWouldBreakTheLine() {
		assertThat(cell("a,b")).isEqualTo("\"a,b\"");
		assertThat(cell("a \"b\"")).isEqualTo("\"a \"\"b\"\"\"");
		assertThat(cell("a\nb")).isEqualTo("\"a\nb\"");
		assertThat(cell("a\rb")).isEqualTo("\"a\rb\"");
	}

	@ParameterizedTest
	@ValueSource(strings = { "=1+1", "+82 10", "-", "@SUM(A1)", "\t=1", "  =1" })
	void keepsExcelFromRunningTextAsAFormula(String text) {
		assertThat(cell(text)).isEqualTo("'" + text);
	}

	@Test
	void keepsNumbersAsNumbers() {
		assertThat(cell(-5L)).isEqualTo("-5");
		assertThat(cell(4.5)).isEqualTo("4.5");
	}

	@Test
	void writesDatesThatExcelKnowsAndNothingForNull() {
		assertThat(cell(LocalDate.of(2026, 12, 31))).isEqualTo("2026-12-31");
		assertThat(cell(LocalDateTime.of(2026, 12, 31, 9, 5))).isEqualTo("2026-12-31 09:05");
		assertThat(cell(null)).isEmpty();
	}

	private static String cell(Object value) {
		String text = CsvFile.of(Arrays.asList(value), List.of(new CsvFile.Column<>("열", (row) -> row))).text();
		return text.substring("\uFEFF열\r\n".length(), text.length() - 2);
	}
}
