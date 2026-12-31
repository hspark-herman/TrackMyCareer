package com.trackmycareer.server.job.repository;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.domain.Job;
import com.trackmycareer.server.job.domain.SalaryCurrency;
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
	 * Finds what the figures of a company are made of, with archived jobs. Without a company, it reads every job.
	 */
	@Query("""
			select j.company.id as companyId, j.appliedStatus as status, j.archivedAt as archivedAt,
				j.appliedDate as appliedDate, j.firstResponseDate as firstResponseDate, j.deadline as deadline,
				j.salaryCurrency as salaryCurrency, j.salaryMin as salaryMin, j.salaryMax as salaryMax,
				j.updatedAt as updatedAt,
				(select max(i.updatedAt) from Interview i where i.job = j) as interviewUpdatedAt,
				(select max(n.updatedAt) from Note n where n.job = j) as noteUpdatedAt
			from Job j where :companyId is null or j.company.id = :companyId""")
	List<JobFigures> findFigures(Long companyId);

	/**
	 * Finds the jobs of a company, newest first, with the archived ones at the end.
	 */
	@Query("""
			select j from Job j join fetch j.company where j.company.id = :companyId
			order by case when j.archivedAt is null then 0 else 1 end, j.createdAt desc, j.id desc""")
	List<Job> findAllOfCompany(Long companyId);

	interface JobFigures {

		Long getCompanyId();

		ApplicationStatus getStatus();

		Instant getArchivedAt();

		LocalDate getAppliedDate();

		LocalDate getFirstResponseDate();

		LocalDateTime getDeadline();

		SalaryCurrency getSalaryCurrency();

		Long getSalaryMin();

		Long getSalaryMax();

		Instant getUpdatedAt();

		Instant getInterviewUpdatedAt();

		Instant getNoteUpdatedAt();
	}

	interface StatusCount {

		ApplicationStatus getStatus();

		long getCount();
	}
}
