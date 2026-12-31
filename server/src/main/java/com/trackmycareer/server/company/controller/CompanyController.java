package com.trackmycareer.server.company.controller;

import java.net.URI;
import java.util.List;

import com.trackmycareer.server.common.CsvResponse;
import com.trackmycareer.server.company.dto.CompanyRequest;
import com.trackmycareer.server.company.dto.CompanyResponse;
import com.trackmycareer.server.company.dto.CompanySummaryResponse;
import com.trackmycareer.server.company.service.CompanyService;
import com.trackmycareer.server.job.dto.JobSummaryResponse;
import com.trackmycareer.server.job.service.JobService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/companies")
@RequiredArgsConstructor
public class CompanyController {

	private final CompanyService companyService;

	private final JobService jobService;

	@GetMapping
	public List<CompanySummaryResponse> findAll() {
		return companyService.findAll();
	}

	/**
	 * Exports the given companies in their order, because the page itself searches, filters, and sorts them.
	 */
	@GetMapping("/export")
	public ResponseEntity<byte[]> export(@RequestParam List<Long> ids) {
		return CsvResponse.of(companyService.export(ids), "companies");
	}

	@GetMapping("/{id}")
	public CompanySummaryResponse findById(@PathVariable Long id) {
		return companyService.findById(id);
	}

	@GetMapping("/{id}/jobs")
	public List<JobSummaryResponse> findJobs(@PathVariable Long id) {
		return jobService.findByCompany(id);
	}

	@PostMapping
	public ResponseEntity<CompanyResponse> create(@Valid @RequestBody CompanyRequest request) {
		CompanyResponse response = companyService.create(request);
		URI location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}")
				.buildAndExpand(response.id()).toUri();
		return ResponseEntity.created(location).body(response);
	}

	@PutMapping("/{id}")
	public CompanyResponse update(@PathVariable Long id, @Valid @RequestBody CompanyRequest request) {
		return companyService.update(id, request);
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable Long id) {
		companyService.delete(id);
	}
}
