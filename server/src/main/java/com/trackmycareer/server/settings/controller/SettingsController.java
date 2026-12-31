package com.trackmycareer.server.settings.controller;

import com.trackmycareer.server.settings.dto.SettingsRequest;
import com.trackmycareer.server.settings.dto.SettingsResponse;
import com.trackmycareer.server.settings.service.SettingsService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/settings")
@RequiredArgsConstructor
public class SettingsController {

	private final SettingsService settingsService;

	@GetMapping
	public SettingsResponse get() {
		return settingsService.get();
	}

	@PutMapping
	public SettingsResponse update(@Valid @RequestBody SettingsRequest request) {
		return settingsService.update(request);
	}
}
