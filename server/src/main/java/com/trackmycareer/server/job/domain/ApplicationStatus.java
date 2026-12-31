package com.trackmycareer.server.job.domain;

public enum ApplicationStatus {
	SAVED("저장"),
	APPLIED("지원 완료"),
	INTERVIEWING("면접 진행"),
	OFFER("오퍼"),
	REJECTED("불합격"),
	WITHDRAWN("지원 취소");

	/** What the screens and files call it. */
	private final String label;

	ApplicationStatus(String label) {
		this.label = label;
	}

	public String getLabel() {
		return label;
	}
}
