package com.trackmycareer.server.backup.service;

import java.util.List;

import com.trackmycareer.server.backup.repository.BackupRepository;
import com.trackmycareer.server.common.BadRequestException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DataDeletionService {

	/** What has to be typed, so that no other request can delete everything by mistake. */
	private static final String CONFIRMATION = "모두 삭제";

	private final BackupRepository backupRepository;

	/**
	 * Deletes everything that was recorded, with archived jobs and drafts. The settings stay.
	 */
	@Transactional
	public void deleteAll(String confirmation) {
		if (confirmation == null || !confirmation.strip().equals(CONFIRMATION)) {
			throw new BadRequestException("모든 데이터를 삭제하려면 '" + CONFIRMATION + "'를 입력해 주세요.");
		}
		List<String> tables = BackupRepository.TABLES.stream()
				.filter((table) -> !table.equals(BackupRepository.SETTINGS)).toList();
		backupRepository.deleteRows(backupRepository.currentSchema(), tables);
	}
}
