package com.trackmycareer.server.company.service;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.TreeMap;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import com.trackmycareer.server.company.domain.Company;
import com.trackmycareer.server.company.dto.CompanySummaryResponse;
import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.domain.SalaryCurrency;
import com.trackmycareer.server.job.repository.JobRepository.JobFigures;

/**
 * Works out what a company shows about its jobs.
 */
final class CompanyFigures {

	private CompanyFigures() {
	}

	static CompanySummaryResponse summarize(Company company, List<JobFigures> jobs, LocalDateTime now) {
		List<JobFigures> current = jobs.stream().filter((job) -> job.getArchivedAt() == null).toList();
		Map<ApplicationStatus, Long> statusCounts = current.stream()
				.collect(Collectors.groupingBy(JobFigures::getStatus, TreeMap::new, Collectors.counting()));
		// Whole minutes, like Job.isExpired.
		LocalDateTime minute = now.truncatedTo(ChronoUnit.MINUTES);
		LocalDateTime nearestDeadline = current.stream()
				.filter((job) -> job.getStatus() == ApplicationStatus.SAVED).map(JobFigures::getDeadline)
				.filter((deadline) -> deadline != null && !deadline.isBefore(minute))
				.min(Comparator.naturalOrder()).orElse(null);
		Instant lastActivityAt = Stream
				.concat(Stream.of(company.getUpdatedAt()),
						jobs.stream().flatMap((job) -> Stream.of(job.getUpdatedAt(), job.getInterviewUpdatedAt(),
								job.getNoteUpdatedAt())))
				.filter(Objects::nonNull).max(Comparator.naturalOrder()).orElseThrow();
		// A response from before the application is a mistake in the dates.
		List<JobFigures> answered = jobs.stream()
				.filter((job) -> job.getAppliedDate() != null && job.getFirstResponseDate() != null
						&& !job.getFirstResponseDate().isBefore(job.getAppliedDate()))
				.toList();
		long responseDays = answered.stream()
				.mapToLong((job) -> ChronoUnit.DAYS.between(job.getAppliedDate(), job.getFirstResponseDate())).sum();
		Salary salary = Salary.of(jobs);
		return new CompanySummaryResponse(company.getId(), company.getCompanyName(), company.getIndustry(),
				company.getAbout(), company.getCreatedAt(), jobs.size(), statusCounts, salary.currency(), salary.min(),
				salary.max(), nearestDeadline, lastActivityAt, answered.size(), responseDays);
	}

	private record Salary(SalaryCurrency currency, Long min, Long max) {

		/**
		 * Amounts in different currencies cannot be compared, so this uses the currency of most jobs, or the first one
		 * of the enum (KRW) when several have as many.
		 */
		static Salary of(List<JobFigures> jobs) {
			Map<SalaryCurrency, List<JobFigures>> byCurrency = jobs.stream()
					.filter((job) -> job.getSalaryCurrency() != null)
					.collect(Collectors.groupingBy(JobFigures::getSalaryCurrency, TreeMap::new, Collectors.toList()));
			SalaryCurrency currency = null;
			for (SalaryCurrency candidate : byCurrency.keySet()) {
				if (currency == null || byCurrency.get(candidate).size() > byCurrency.get(currency).size()) {
					currency = candidate;
				}
			}
			if (currency == null) {
				return new Salary(null, null, null);
			}
			List<Long> mins = amounts(byCurrency.get(currency), true);
			List<Long> maxes = amounts(byCurrency.get(currency), false);
			if (mins.isEmpty() || maxes.isEmpty()) {
				return new Salary(currency, mins.isEmpty() ? null : Collections.min(mins),
						maxes.isEmpty() ? null : Collections.max(maxes));
			}
			// A job can have only one of the amounts, which may lie outside the range of the others.
			return new Salary(currency, Math.min(Collections.min(mins), Collections.min(maxes)),
					Math.max(Collections.max(mins), Collections.max(maxes)));
		}

		private static List<Long> amounts(List<JobFigures> jobs, boolean lowest) {
			return jobs.stream().map((job) -> lowest ? job.getSalaryMin() : job.getSalaryMax())
					.filter(Objects::nonNull).toList();
		}
	}
}
