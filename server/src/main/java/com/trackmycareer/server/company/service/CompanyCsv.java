package com.trackmycareer.server.company.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Stream;

import com.trackmycareer.server.common.CsvFile;
import com.trackmycareer.server.common.CsvFile.Column;
import com.trackmycareer.server.company.dto.CompanySummaryResponse;
import com.trackmycareer.server.job.domain.ApplicationStatus;

/**
 * The CSV file of companies, with their figures. The counts by status leave out archived jobs, like the page.
 */
final class CompanyCsv {

	private static final List<Column<CompanySummaryResponse>> COLUMNS = columns();

	private CompanyCsv() {
	}

	static CsvFile of(List<CompanySummaryResponse> companies) {
		return CsvFile.of(companies, COLUMNS);
	}

	private static List<Column<CompanySummaryResponse>> columns() {
		List<Column<CompanySummaryResponse>> columns = new ArrayList<>(List.of(
				new Column<>("회사", CompanySummaryResponse::companyName),
				new Column<>("업종", CompanySummaryResponse::industry),
				new Column<>("전체 공고(보관 포함)", CompanySummaryResponse::jobCount),
				new Column<>("진행 중", (company) -> Stream
						.of(ApplicationStatus.APPLIED, ApplicationStatus.INTERVIEWING, ApplicationStatus.OFFER)
						.mapToLong((status) -> count(company, status)).sum())));
		for (ApplicationStatus status : ApplicationStatus.values()) {
			columns.add(new Column<>(status.getLabel(), (company) -> count(company, status)));
		}
		columns.addAll(List.of(
				new Column<>("평균 응답(일)", CompanyCsv::averageResponse),
				new Column<>("연봉 최소", CompanySummaryResponse::salaryMin),
				new Column<>("연봉 최대", CompanySummaryResponse::salaryMax),
				new Column<>("통화", CompanySummaryResponse::salaryCurrency),
				new Column<>("가까운 마감일",
						(company) -> (company.nearestDeadline() != null) ? company.nearestDeadline().toLocalDate() : null),
				new Column<>("최근 활동일", (company) -> toDate(company.lastActivityAt())),
				new Column<>("등록일", (company) -> toDate(company.createdAt()))));
		return List.copyOf(columns);
	}

	private static long count(CompanySummaryResponse company, ApplicationStatus status) {
		return company.statusCounts().getOrDefault(status, 0L);
	}

	private static Double averageResponse(CompanySummaryResponse company) {
		return (company.responseCount() > 0)
				? Math.round(10.0 * company.responseDays() / company.responseCount()) / 10.0 : null;
	}

	private static LocalDate toDate(Instant time) {
		return LocalDate.ofInstant(time, ZoneId.systemDefault());
	}
}
