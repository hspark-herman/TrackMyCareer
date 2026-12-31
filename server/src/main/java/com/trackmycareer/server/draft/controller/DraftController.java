package com.trackmycareer.server.draft.controller;

import java.net.URI;
import java.util.List;

import com.trackmycareer.server.draft.domain.DraftKind;
import com.trackmycareer.server.draft.dto.DraftCreateRequest;
import com.trackmycareer.server.draft.dto.DraftResponse;
import com.trackmycareer.server.draft.dto.DraftUpdateRequest;
import com.trackmycareer.server.draft.service.DraftService;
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
@RequestMapping("/api/drafts")
@RequiredArgsConstructor
public class DraftController {

	private final DraftService draftService;

	@GetMapping
	public List<DraftResponse> findAll(@RequestParam DraftKind kind) {
		return draftService.findAll(kind);
	}

	@GetMapping("/{id}")
	public DraftResponse findById(@PathVariable Long id) {
		return draftService.findById(id);
	}

	@PostMapping
	public ResponseEntity<DraftResponse> create(@Valid @RequestBody DraftCreateRequest request) {
		DraftResponse response = draftService.create(request);
		URI location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}")
				.buildAndExpand(response.id()).toUri();
		return ResponseEntity.created(location).body(response);
	}

	@PutMapping("/{id}")
	public DraftResponse update(@PathVariable Long id, @Valid @RequestBody DraftUpdateRequest request) {
		return draftService.update(id, request);
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable Long id) {
		draftService.delete(id);
	}
}
