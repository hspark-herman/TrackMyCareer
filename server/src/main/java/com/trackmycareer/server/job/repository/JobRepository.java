package com.trackmycareer.server.job.repository;

import java.time.LocalDateTime;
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
	List<Job> findAllByArchivedAtIsNullOrderByCompanyCompanyNameAscJobTitleAscIdAsc();

	/**
	 * Finds saved jobs that are not archived and whose deadline is in a period, nearest first.
	 * @param from the first moment of the period
	 * @param until the first moment after it
	 */
	@Query("""
			select j from Job j join fetch j.company
			where j.appliedStatus = SAVED and j.archivedAt is null and j.deadline >= :from and j.deadline < :until
			order by j.deadline, j.id""")
	List<Job> findUpcomingDeadlines(LocalDateTime from, LocalDateTime until);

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

	/**
	 * Counts the jobs of each company, with archived ones. Companies without any job are left out.
	 */
	@Query("select j.company.id as companyId, count(j) as count from Job j group by j.company.id")
	List<CompanyCount> countByCompany();

	interface CompanyCount {

		Long getCompanyId();

		long getCount();
	}

	interface StatusCount {

		ApplicationStatus getStatus();

		long getCount();
	}
}
