package com.trackmycareer.server.backup.dto;

/**
 * How many rows a backup would hold now. Jobs include archived ones.
 */
public record BackupSummaryResponse(long jobs, long companies, long interviews, long notes) {
}
