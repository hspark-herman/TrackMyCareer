package com.trackmycareer.server.interview.repository;

import com.trackmycareer.server.interview.domain.Interview;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InterviewRepository extends JpaRepository<Interview, Long> {
}
