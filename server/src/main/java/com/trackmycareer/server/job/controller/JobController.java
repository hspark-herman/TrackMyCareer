package com.trackmycareer.server.job.controller;

import java.net.URI;
import java.util.List;

import com.trackmycareer.server.common.CsvResponse;
import com.trackmycareer.server.common.PageResponse;
import com.trackmycareer.server.job.dto.DuplicateJobResponse;
import com.trackmycareer.server.job.dto.JobArchiveRequest;
import com.trackmycareer.server.job.dto.JobFilterRequest;
import com.trackmycareer.server.job.dto.JobOptionResponse;
import com.trackmycareer.server.job.dto.JobRequest;
import com.trackmycareer.server.job.dto.JobResponse;
import com.trackmycareer.server.job.dto.JobSearchRequest;
import com.trackmycareer.server.job.dto.JobStatusCountsResponse;
import com.trackmycareer.server.job.dto.JobStatusRequest;
import com.trackmycareer.server.job.dto.JobSummaryResponse;
import com.trackmycareer.server.job.service.JobService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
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
@RequestMapping("/api/jobs")
@RequiredArgsConstructor
public class JobController {

	private final JobService jobService;

	@GetMapping
	public PageResponse<JobSummaryResponse> search(@Valid @ModelAttribute JobFilterRequest filter,
			@Valid @ModelAttribute JobSearchRequest request) {
		return jobService.search(filter, request);
	}

	@GetMapping("/{id}")
	public JobResponse findById(@PathVariable Long id) {
		return jobService.findById(id);
	}

	@GetMapping("/status-counts")
	public JobStatusCountsResponse countByStatus(@Valid @ModelAttribute JobFilterRequest filter) {
		return jobService.countByStatus(filter);
	}

	/**
	 * Exports every page of the list. Its page and size are ignored.
	 */
	@GetMapping("/export")
	public ResponseEntity<byte[]> export(@Valid @ModelAttribute JobFilterRequest filter,
			@Valid @ModelAttribute JobSearchRequest request) {
		return CsvResponse.of(jobService.export(filter, request), "jobs");
	}

	@GetMapping("/export/all")
	public ResponseEntity<byte[]> exportAll() {
		return CsvResponse.of(jobService.exportAll(), "jobs");
	}

	@GetMapping("/sources")
	public List<String> findSources() {
		return jobService.findSources();
	}

	@GetMapping("/duplicates")
	public List<DuplicateJobResponse> findDuplicates(@RequestParam String url) {
		return jobService.findDuplicates(url);
	}

	@GetMapping("/options")
	public List<JobOptionResponse> findOptions() {
		return jobService.findOptions();
	}

	@PostMapping
	public ResponseEntity<JobResponse> create(@RequestParam(required = false) Long draftId,
			@Valid @RequestBody JobRequest request) {
		JobResponse response = jobService.create(request, draftId);
		URI location = ServletUriComponentsBuilder.fromCurrentRequestUri().path("/{id}")
				.buildAndExpand(response.id()).toUri();
		return ResponseEntity.created(location).body(response);
	}

	@PutMapping("/{id}")
	public JobResponse update(@PathVariable Long id,
			@Validated(JobRequest.Update.class) @RequestBody JobRequest request) {
		return jobService.update(id, request);
	}

	@PutMapping("/{id}/status")
	public JobResponse updateStatus(@PathVariable Long id, @Valid @RequestBody JobStatusRequest request) {
		return jobService.updateStatus(id, request);
	}

	@PutMapping("/{id}/archive")
	public JobResponse archive(@PathVariable Long id,
			@Valid @RequestBody(required = false) JobArchiveRequest request) {
		return jobService.archive(id, request);
	}

	@DeleteMapping("/{id}/archive")
	public JobResponse unarchive(@PathVariable Long id) {
		return jobService.unarchive(id);
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable Long id) {
		jobService.delete(id);
	}
}
