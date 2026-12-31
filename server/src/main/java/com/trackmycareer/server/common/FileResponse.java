package com.trackmycareer.server.common;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

/**
 * Sends a text file as a download, with the number of its entries in a header.
 */
public final class FileResponse {

	private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("yyyy-MM-dd-HHmm");

	private FileResponse() {
	}

	/**
	 * @param subtype of the media type, such as csv
	 * @param content what the file holds, for its name
	 */
	public static ResponseEntity<byte[]> of(String subtype, String content, String extension, String text, int count) {
		String name = "track-my-career-" + content + "-" + TIME.format(LocalDateTime.now()) + "." + extension;
		return ResponseEntity.ok().contentType(new MediaType("text", subtype, StandardCharsets.UTF_8))
				.header(HttpHeaders.CONTENT_DISPOSITION,
						ContentDisposition.attachment().filename(name).build().toString())
				.header("X-Row-Count", String.valueOf(count)).body(text.getBytes(StandardCharsets.UTF_8));
	}
}
