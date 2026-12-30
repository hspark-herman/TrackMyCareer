package com.trackmycareer.server.company.repository;

import java.util.List;

import com.trackmycareer.server.company.domain.Company;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CompanyRepository extends JpaRepository<Company, Long> {

	List<Company> findAllByOrderByCompanyNameAsc();

	boolean existsByCompanyNameIgnoreCase(String companyName);

	boolean existsByCompanyNameIgnoreCaseAndIdNot(String companyName, Long id);
}
