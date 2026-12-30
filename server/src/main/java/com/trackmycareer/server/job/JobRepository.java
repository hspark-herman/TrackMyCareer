package com.trackmycareer.server.job;

import org.springframework.data.jpa.repository.JpaRepository;

public interface JobRepository extends JpaRepository<Job, Long> {

	boolean existsByCompanyId(Long companyId);
}
