package com.trackmycareer.server.note.controller;

import java.net.URI;
import java.util.List;

import com.trackmycareer.server.note.dto.NoteCreateRequest;
import com.trackmycareer.server.note.dto.NoteResponse;
import com.trackmycareer.server.note.dto.NoteUpdateRequest;
import com.trackmycareer.server.note.service.NoteService;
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
@RequestMapping("/api/notes")
@RequiredArgsConstructor
public class NoteController {

	private final NoteService noteService;

	@GetMapping
	public List<NoteResponse> findAll(@RequestParam(required = false) Long jobId,
			@RequestParam(required = false) Long companyId) {
		if (companyId != null) {
			return noteService.findAllOfCompany(companyId);
		}
		return (jobId != null) ? noteService.findAll(jobId) : noteService.findAll();
	}

	@GetMapping("/{id}")
	public NoteResponse findById(@PathVariable Long id) {
		return noteService.findById(id);
	}

	@PostMapping
	public ResponseEntity<NoteResponse> create(@Valid @RequestBody NoteCreateRequest request) {
		NoteResponse response = noteService.create(request);
		URI location = ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}")
				.buildAndExpand(response.id()).toUri();
		return ResponseEntity.created(location).body(response);
	}

	@PutMapping("/{id}")
	public NoteResponse update(@PathVariable Long id, @Valid @RequestBody NoteUpdateRequest request) {
		return noteService.update(id, request);
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable Long id) {
		noteService.delete(id);
	}
}
