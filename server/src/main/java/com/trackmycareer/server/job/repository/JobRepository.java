package com.trackmycareer.server.job.repository;

import java.util.List;

import com.trackmycareer.server.job.domain.Job;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface JobRepository extends JpaRepository<Job, Long> {

	boolean existsByCompanyId(Long companyId);

	@EntityGraph(attributePaths = "company")
	List<Job> findAllByJobUrlOrderByIdAsc(String jobUrl);
}
