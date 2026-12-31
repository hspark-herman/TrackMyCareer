package com.trackmycareer.server.job.domain;

public enum WorkType {
	REMOTE("원격"),
	HYBRID("하이브리드"),
	ON_SITE("사무실 출근");

	/** What the screens and files call it. */
	private final String label;

	WorkType(String label) {
		this.label = label;
	}

	public String getLabel() {
		return label;
	}
}
