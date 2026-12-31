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
	String TEXT_CONDITION = """
			(lower(j.jobTitle) like lower(:pattern) escape '!'
				or lower(c.companyName) like lower(:pattern) escape '!'
				or exists (select 1 from Note n where n.job = j and lower(n.note) like lower(:pattern) escape '!'))
			""";

	String SEARCH_CONDITION = """
			where (:status is null or j.appliedStatus = :status)
				and ((:archived = true and j.archivedAt is not null) or (:archived = false and j.archivedAt is null))
				and\s""" + TEXT_CONDITION;

	boolean existsByCompanyId(Long companyId);

	long countByAppliedDateIsNotNull();

	long countByAppliedStatusAndArchivedAtIsNull(ApplicationStatus appliedStatus);

	@EntityGraph(attributePaths = "company")
	List<Job> findAllByJobUrlOrderByIdAsc(String jobUrl);

	@EntityGraph(attributePaths = "company")
	List<Job> findAllByAppliedStatusAndArchivedAtIsNullAndDeadlineBetweenOrderByDeadlineAscIdAsc(
			ApplicationStatus appliedStatus, LocalDate from, LocalDate to);

	/**
	 * Finds jobs whose title, company name, or any note matches a LIKE pattern that uses {@code !} as its escape
	 * character. A null status matches every status. Returns either the archived jobs or all others, never both.
	 */
	@Query(value = "select j from Job j join fetch j.company c " + SEARCH_CONDITION,
			countQuery = "select count(j) from Job j join j.company c " + SEARCH_CONDITION)
	Page<Job> search(String pattern, ApplicationStatus status, boolean archived, Pageable pageable);

	/**
	 * Counts the matching jobs that are not archived, by status. Statuses without any job are left out.
	 */
	@Query("select j.appliedStatus as status, count(j) as count from Job j join j.company c where j.archivedAt is null and "
			+ TEXT_CONDITION + " group by j.appliedStatus")
	List<StatusCount> countByStatus(String pattern);

	@Query("select count(j) from Job j join j.company c where j.archivedAt is not null and " + TEXT_CONDITION)
	long countArchived(String pattern);

	interface StatusCount {

		ApplicationStatus getStatus();

		long getCount();
	}
}
