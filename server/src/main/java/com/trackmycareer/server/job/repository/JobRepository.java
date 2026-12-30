package com.trackmycareer.server.job.repository;

import java.time.LocalDate;
import java.util.List;

import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.domain.Job;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface JobRepository extends JpaRepository<Job, Long> {

	// Notes use EXISTS rather than a join, so a job with several matching notes is returned and counted once.
	String SEARCH_CONDITION = """
			where (:status is null or j.appliedStatus = :status)
			and (lower(j.jobTitle) like lower(:pattern) escape '!'
				or lower(c.companyName) like lower(:pattern) escape '!'
				or exists (select 1 from Note n where n.job = j and lower(n.note) like lower(:pattern) escape '!'))
			""";

	boolean existsByCompanyId(Long companyId);

	long countByAppliedDateIsNotNull();

	long countByAppliedStatus(ApplicationStatus appliedStatus);

	@EntityGraph(attributePaths = "company")
	List<Job> findAllByJobUrlOrderByIdAsc(String jobUrl);

	@EntityGraph(attributePaths = "company")
	List<Job> findAllByAppliedStatusAndDeadlineBetweenOrderByDeadlineAscIdAsc(ApplicationStatus appliedStatus,
			LocalDate from, LocalDate to);

	/**
	 * Finds jobs whose title, company name, or any note matches a LIKE pattern that uses {@code !} as its escape
	 * character. A null status matches every status.
	 */
	@Query(value = "select j from Job j join fetch j.company c " + SEARCH_CONDITION,
			countQuery = "select count(j) from Job j join j.company c " + SEARCH_CONDITION)
	Page<Job> search(String pattern, ApplicationStatus status, Pageable pageable);
}
