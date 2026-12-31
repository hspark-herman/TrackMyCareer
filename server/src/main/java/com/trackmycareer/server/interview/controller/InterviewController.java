package com.trackmycareer.server.interview.controller;

import java.net.URI;
import java.util.List;

import com.trackmycareer.server.common.FileResponse;
import com.trackmycareer.server.interview.dto.CalendarFile;
import com.trackmycareer.server.interview.dto.InterviewOverlapRequest;
import com.trackmycareer.server.interview.dto.InterviewOverlapsResponse;
import com.trackmycareer.server.interview.dto.InterviewRequest;
import com.trackmycareer.server.interview.dto.InterviewResponse;
import com.trackmycareer.server.interview.service.InterviewService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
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
@RequestMapping("/api/interviews")
@RequiredArgsConstructor
public class InterviewController {

	private final InterviewService interviewService;

	@GetMapping
	public List<InterviewResponse> findAll(@RequestParam(required = false) Long jobId,
			@RequestParam(required = false) Long companyId) {
		if (companyId != null) {
			return interviewService.findAllOfCompany(companyId);
		}
		return (jobId != null) ? interviewService.findAll(jobId) : interviewService.findAll();
	}

	@GetMapping("/{id}")
	public InterviewResponse findById(@PathVariable Long id) {
		return interviewService.findById(id);
	}

	@GetMapping("/overlaps")
	public InterviewOverlapsResponse findOverlaps(@Valid @ModelAttribute InterviewOverlapRequest request) {
		return interviewService.findOverlaps(request);
	}

	@GetMapping("/calendar")
	public ResponseEntity<byte[]> exportUpcoming() {
		CalendarFile file = interviewService.exportUpcoming();
		return FileResponse.of("calendar", "interviews", "ics", file.text(), file.eventCount());
	}

	@PostMapping
	public ResponseEntity<InterviewResponse> create(@RequestParam(required = false) Long draftId,
			@Valid @RequestBody InterviewRequest request) {
		InterviewResponse response = interviewService.create(request, draftId);
		URI location = ServletUriComponentsBuilder.fromCurrentRequestUri().path("/{id}")
				.buildAndExpand(response.id()).toUri();
		return ResponseEntity.created(location).body(response);
	}

	@PutMapping("/{id}")
	public InterviewResponse update(@PathVariable Long id, @Valid @RequestBody InterviewRequest request) {
		return interviewService.update(id, request);
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable Long id) {
		interviewService.delete(id);
	}
}
