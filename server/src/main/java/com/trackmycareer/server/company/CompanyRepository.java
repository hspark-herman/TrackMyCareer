package com.trackmycareer.server.company;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CompanyRepository extends JpaRepository<Company, Long> {

	List<Company> findAllByOrderByCompanyNameAsc();

	boolean existsByCompanyNameIgnoreCase(String companyName);

	boolean existsByCompanyNameIgnoreCaseAndIdNot(String companyName, Long id);
}
