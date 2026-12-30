package com.trackmycareer.server.interview.controller;

import java.net.URI;
import java.util.List;

import com.trackmycareer.server.interview.dto.InterviewCreateRequest;
import com.trackmycareer.server.interview.dto.InterviewResponse;
import com.trackmycareer.server.interview.dto.InterviewUpdateRequest;
import com.trackmycareer.server.interview.service.InterviewService;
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
@RequestMapping("/api/interviews")
@RequiredArgsConstructor
public class InterviewController {

	private final InterviewService interviewService;

	@GetMapping
	public List<InterviewResponse> findAll(@RequestParam Long jobId) {
		return interviewService.findAll(jobId);
	}

	@GetMapping("/{id}")
	public InterviewResponse findById(@PathVariable Long id) {
		return interviewService.findById(id);
	}

	@PostMapping
	public ResponseEntity<InterviewResponse> create(@Valid @RequestBody InterviewCreateRequest request) {
		InterviewResponse response = interviewService.create(request);
		URI location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}")
				.buildAndExpand(response.id()).toUri();
		return ResponseEntity.created(location).body(response);
	}

	@PutMapping("/{id}")
	public InterviewResponse update(@PathVariable Long id, @Valid @RequestBody InterviewUpdateRequest request) {
		return interviewService.update(id, request);
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable Long id) {
		interviewService.delete(id);
	}
}
