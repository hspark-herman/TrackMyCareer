package com.trackmycareer.server.interview.repository;

import java.time.LocalDateTime;
import java.util.List;

import com.trackmycareer.server.interview.domain.Interview;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InterviewRepository extends JpaRepository<Interview, Long> {

	@EntityGraph(attributePaths = "interviewers")
	List<Interview> findAllByJobIdOrderByInterviewAtAscIdAsc(Long jobId);

	/**
	 * Finds the interviews of every job that is not archived, earliest first.
	 */
	@EntityGraph(attributePaths = { "job", "job.company", "interviewers" })
	List<Interview> findAllByJobArchivedAtIsNullOrderByInterviewAtAscIdAsc();

	@EntityGraph(attributePaths = { "job", "job.company", "interviewers" })
	List<Interview> findAllByJobCompanyIdAndJobArchivedAtIsNullOrderByInterviewAtAscIdAsc(Long companyId);

	/**
	 * Finds the interviews from a moment on, nearest first, leaving out those of archived jobs.
	 */
	@EntityGraph(attributePaths = { "job", "job.company" })
	List<Interview> findAllByInterviewAtGreaterThanEqualAndJobArchivedAtIsNullOrderByInterviewAtAscIdAsc(
			LocalDateTime from);

	/**
	 * Finds the interviews that start inside a period, earliest first, leaving out those of archived jobs.
	 */
	@EntityGraph(attributePaths = { "job", "job.company" })
	List<Interview> findAllByInterviewAtAfterAndInterviewAtBeforeAndJobArchivedAtIsNullOrderByInterviewAtAscIdAsc(
			LocalDateTime after, LocalDateTime before);
}
