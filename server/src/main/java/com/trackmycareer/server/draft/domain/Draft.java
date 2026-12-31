package com.trackmycareer.server.draft.domain;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * A job or an interview that was started but not saved.
 */
@Entity
@Table(name = "drafts")
public class Draft {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, updatable = false)
	private DraftKind kind;

	/** What the form holds, as JSON. */
	@JdbcTypeCode(SqlTypes.JSON)
	@Column(nullable = false)
	private String content;

	@CreationTimestamp
	@Column(nullable = false, updatable = false)
	private Instant createdAt;

	@Column(nullable = false)
	private Instant updatedAt;

	protected Draft() {
		// Required by JPA
	}

	public Draft(DraftKind kind, String content, Instant savedAt) {
		this.kind = kind;
		save(content, savedAt);
	}

	public void save(String content, Instant savedAt) {
		this.content = content;
		this.updatedAt = savedAt;
	}

	public Long getId() {
		return id;
	}

	public DraftKind getKind() {
		return kind;
	}

	public String getContent() {
		return content;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}
}
