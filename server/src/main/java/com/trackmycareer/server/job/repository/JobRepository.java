package com.trackmycareer.server.job.repository;

import com.trackmycareer.server.job.domain.Job;
import org.springframework.data.jpa.repository.JpaRepository;

public interface JobRepository extends JpaRepository<Job, Long> {

	boolean existsByCompanyId(Long companyId);
}
