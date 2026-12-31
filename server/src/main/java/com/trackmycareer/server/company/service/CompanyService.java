package com.trackmycareer.server.company.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

import com.trackmycareer.server.common.ConflictException;
import com.trackmycareer.server.common.CsvFile;
import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.company.domain.Company;
import com.trackmycareer.server.company.dto.CompanyRequest;
import com.trackmycareer.server.company.dto.CompanyResponse;
import com.trackmycareer.server.company.dto.CompanySummaryResponse;
import com.trackmycareer.server.company.repository.CompanyRepository;
import com.trackmycareer.server.job.repository.JobRepository;
import com.trackmycareer.server.job.repository.JobRepository.JobFigures;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CompanyService {

	private final CompanyRepository companyRepository;

	private final JobRepository jobRepository;

	public List<CompanySummaryResponse> findAll() {
		Map<Long, List<JobFigures>> jobs = jobRepository.findFigures(null).stream()
				.collect(Collectors.groupingBy(JobFigures::getCompanyId));
		LocalDateTime now = LocalDateTime.now();
		return companyRepository.findAllByOrderByCompanyNameAsc().stream()
				.map((company) -> CompanyFigures.summarize(company, jobs.getOrDefault(company.getId(), List.of()), now))
				.toList();
	}

	/**
	 * Writes these companies in the given order, without any that was deleted meanwhile.
	 */
	public CsvFile export(List<Long> ids) {
		Map<Long, CompanySummaryResponse> companies = findAll().stream()
				.collect(Collectors.toMap(CompanySummaryResponse::id, Function.identity()));
		return CompanyCsv.of(ids.stream().map(companies::get).filter(Objects::nonNull).toList());
	}

	public CompanySummaryResponse findById(Long id) {
		return CompanyFigures.summarize(getCompany(id), jobRepository.findFigures(id), LocalDateTime.now());
	}

	@Transactional
	public CompanyResponse create(CompanyRequest request) {
		if (companyRepository.existsByCompanyNameIgnoreCase(request.companyName())) {
			throw duplicateName(request);
		}
		return save(new Company(request.companyName()), request);
	}

	@Transactional
	public CompanyResponse update(Long id, CompanyRequest request) {
		Company company = getCompany(id);
		if (companyRepository.existsByCompanyNameIgnoreCaseAndIdNot(request.companyName(), id)) {
			throw duplicateName(request);
		}
		return save(company, request);
	}

	@Transactional
	public void delete(Long id) {
		Company company = getCompany(id);
		if (jobRepository.existsByCompanyId(id)) {
			throw hasJobs();
		}
		try {
			companyRepository.delete(company);
			companyRepository.flush();
		}
		catch (DataIntegrityViolationException ex) {
			// A job was added after the check above.
			throw hasJobs();
		}
	}

	private CompanyResponse save(Company company, CompanyRequest request) {
		company.setCompanyName(request.companyName());
		company.setIndustry(request.industry());
		company.setAbout(request.about());
		try {
			return toResponse(companyRepository.saveAndFlush(company));
		}
		catch (DataIntegrityViolationException ex) {
			// Another request saved the same name after the duplicate check.
			throw duplicateName(request);
		}
	}

	private Company getCompany(Long id) {
		return companyRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("회사(id: " + id + ")를 찾을 수 없습니다."));
	}

	private CompanyResponse toResponse(Company company) {
		return new CompanyResponse(company.getId(), company.getCompanyName(), company.getIndustry(),
				company.getAbout());
	}

	private static ConflictException duplicateName(CompanyRequest request) {
		return new ConflictException("같은 이름의 회사가 이미 있습니다: " + request.companyName());
	}

	private static ConflictException hasJobs() {
		return new ConflictException("연결된 공고가 있어 회사를 삭제할 수 없습니다. 공고를 먼저 삭제해 주세요.");
	}
}
