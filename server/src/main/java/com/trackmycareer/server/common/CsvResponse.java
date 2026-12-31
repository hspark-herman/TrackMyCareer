package com.trackmycareer.server.common;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

/**
 * Sends a {@link CsvFile} as a download, with the number of its rows in a header.
 */
public final class CsvResponse {

	private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("yyyy-MM-dd-HHmm");

	private static final MediaType CSV = new MediaType("text", "csv", StandardCharsets.UTF_8);

	private CsvResponse() {
	}

	/**
	 * @param content what the file holds, for its name
	 */
	public static ResponseEntity<byte[]> of(CsvFile file, String content) {
		String name = "track-my-career-" + content + "-" + TIME.format(LocalDateTime.now()) + ".csv";
		return ResponseEntity.ok().contentType(CSV)
				.header(HttpHeaders.CONTENT_DISPOSITION,
						ContentDisposition.attachment().filename(name).build().toString())
				.header("X-Row-Count", String.valueOf(file.rowCount()))
				.body(file.text().getBytes(StandardCharsets.UTF_8));
	}
}
