package com.trackmycareer.server.job.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;

import com.trackmycareer.server.common.CsvFile;
import com.trackmycareer.server.common.CsvFile.Column;
import com.trackmycareer.server.job.domain.Job;

/**
 * The CSV file of jobs. It leaves out the job description and the cover letter, which are too long for a table.
 */
final class JobCsv {

	/** Stands for a deadline without a time. */
	private static final LocalTime END_OF_DAY = LocalTime.of(23, 59);

	private static final List<Column<Job>> COLUMNS = List.of(
			new Column<>("공고 제목", Job::getJobTitle),
			new Column<>("회사", (job) -> job.getCompany().getCompanyName()),
			new Column<>("담당 업무", Job::getTeam),
			new Column<>("상태", (job) -> job.getAppliedStatus().getLabel()),
			new Column<>("지원일", Job::getAppliedDate),
			new Column<>("첫 회신일", Job::getFirstResponseDate),
			new Column<>("마감일", (job) -> toDeadline(job.getDeadline())),
			new Column<>("출처", Job::getSource),
			new Column<>("연봉 최소", Job::getSalaryMin),
			new Column<>("연봉 최대", Job::getSalaryMax),
			new Column<>("통화", Job::getSalaryCurrency),
			new Column<>("연봉(예전 입력)", Job::getSalaryRange),
			new Column<>("근무지", Job::getLocation),
			new Column<>("근무 형태", (job) -> (job.getWorkType() != null) ? job.getWorkType().getLabel() : null),
			new Column<>("공고 URL", Job::getJobUrl),
			new Column<>("이력서 버전", Job::getResumeVersion),
			new Column<>("보관일", (job) -> toDate(job.getArchivedAt())),
			new Column<>("추가일", (job) -> toDate(job.getCreatedAt())));

	private JobCsv() {
	}

	static CsvFile of(List<Job> jobs) {
		return CsvFile.of(jobs, COLUMNS);
	}

	private static Object toDeadline(LocalDateTime deadline) {
		boolean hasTime = deadline != null
				&& !deadline.toLocalTime().truncatedTo(ChronoUnit.MINUTES).equals(END_OF_DAY);
		return (deadline == null || hasTime) ? deadline : deadline.toLocalDate();
	}

	private static LocalDate toDate(Instant time) {
		return (time != null) ? LocalDate.ofInstant(time, ZoneId.systemDefault()) : null;
	}
}
