package com.trackmycareer.server.settings.repository;

import com.trackmycareer.server.settings.domain.Settings;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SettingsRepository extends JpaRepository<Settings, Long> {
}
