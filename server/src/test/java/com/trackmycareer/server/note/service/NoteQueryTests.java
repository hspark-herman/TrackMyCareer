package com.trackmycareer.server.note.service;

import java.time.Instant;

import com.trackmycareer.server.company.domain.Company;
import com.trackmycareer.server.job.domain.Job;
import com.trackmycareer.server.note.domain.Note;
import com.trackmycareer.server.note.dto.NoteResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.context.annotation.Import;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(NoteService.class)
class NoteQueryTests {

	private static final String COMPANY = "NoteQueryTests";

	@Autowired
	private NoteService noteService;

	@Autowired
	private TestEntityManager entityManager;

	@Test
	void listsNotesOfCompanyNewestFirstExceptThoseOfArchivedJobs() {
		Company company = entityManager.persist(new Company(COMPANY));
		Job job = entityManager.persist(new Job(company, "Developer"));
		Note older = entityManager.persist(new Note(job, "older"));
		Note newer = entityManager.persist(new Note(entityManager.persist(new Job(company, "Designer")), "newer"));
		Job archived = new Job(company, "Archived");
		archived.archive(Instant.now());
		entityManager.persist(new Note(entityManager.persist(archived), "archived"));
		Company other = entityManager.persist(new Company("NoteQueryTests 2"));
		entityManager.persist(new Note(entityManager.persist(new Job(other, "Other")), "other"));

		assertThat(noteService.findAllOfCompany(company.getId())).extracting(NoteResponse::id)
				.containsExactly(newer.getId(), older.getId());
	}

	@Test
	void listsNotesOfEveryJobNewestFirstExceptArchivedOnes() {
		Company company = entityManager.persist(new Company(COMPANY));
		Company other = entityManager.persist(new Company(COMPANY + " 2"));
		Note older = entityManager.persist(new Note(entityManager.persist(new Job(company, "Developer")), "older"));
		Note newer = entityManager.persist(new Note(entityManager.persist(new Job(other, "Designer")), "newer"));
		Job archived = new Job(company, "Archived");
		archived.archive(Instant.now());
		entityManager.persist(new Note(entityManager.persist(archived), "archived"));
		entityManager.flush();
		entityManager.clear();

		// The table may already hold real notes.
		assertThat(noteService.findAll()).filteredOn((note) -> note.companyName().startsWith(COMPANY))
				.extracting(NoteResponse::id).containsExactly(newer.getId(), older.getId());
	}
}
