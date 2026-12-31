package com.trackmycareer.server.common;

import org.springframework.http.ResponseEntity;

/**
 * Sends a {@link CsvFile} as a download, with the number of its rows in a header.
 */
public final class CsvResponse {

	private CsvResponse() {
	}

	/**
	 * @param content what the file holds, for its name
	 */
	public static ResponseEntity<byte[]> of(CsvFile file, String content) {
		return FileResponse.of("csv", content, "csv", file.text(), file.rowCount());
	}
}
