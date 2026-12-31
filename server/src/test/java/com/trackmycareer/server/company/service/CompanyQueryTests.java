package com.trackmycareer.server.company.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

import com.trackmycareer.server.common.CsvFile;
import com.trackmycareer.server.company.domain.Company;
import com.trackmycareer.server.company.dto.CompanySummaryResponse;
import com.trackmycareer.server.interview.domain.Interview;
import com.trackmycareer.server.interview.domain.InterviewFormat;
import com.trackmycareer.server.interview.domain.InterviewType;
import com.trackmycareer.server.interview.dto.InterviewRequest;
import com.trackmycareer.server.interview.dto.InterviewerDto;
import com.trackmycareer.server.interview.service.InterviewService;
import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.domain.Job;
import com.trackmycareer.server.job.domain.SalaryCurrency;
import com.trackmycareer.server.note.domain.Note;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.context.annotation.Import;

import static org.assertj.core.api.Assertions.assertThat;

/** What a company shows about its jobs. */
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import({ CompanyService.class, InterviewService.class })
class CompanyQueryTests {

	private static final Instant LONG_AGO = Instant.parse("2020-01-01T00:00:00Z");

	private static final Instant LATER = Instant.parse("2020-06-01T00:00:00Z");

	@Autowired
	private CompanyService companyService;

	@Autowired
	private InterviewService interviewService;

	@Autowired
	private TestEntityManager entityManager;

	private Company company;

	@BeforeEach
	void createCompany() {
		company = entityManager.persist(new Company("CompanyQueryTests"));
	}

	@Test
	void listsCompaniesByNameEvenWithoutJobs() {
		Company other = entityManager.persist(new Company("CompanyQueryTests 2"));
		job(ApplicationStatus.SAVED);
		job(ApplicationStatus.SAVED);
		job(ApplicationStatus.SAVED);

		List<CompanySummaryResponse> companies = companyService.findAll().stream()
				.filter((item) -> List.of(company.getId(), other.getId()).contains(item.id())).toList();

		assertThat(companies).extracting(CompanySummaryResponse::companyName)
				.containsExactly("CompanyQueryTests", "CompanyQueryTests 2");
		assertThat(companies).extracting(CompanySummaryResponse::jobCount).containsExactly(3L, 0L);
		assertThat(companies.getLast()).satisfies((empty) -> {
			assertThat(empty.statusCounts()).isEmpty();
			assertThat(empty.salaryCurrency()).isNull();
			assertThat(empty.nearestDeadline()).isNull();
			assertThat(empty.responseCount()).isZero();
		});
	}

	@Test
	void exportsTheGivenCompaniesInTheirOrder() {
		Company other = entityManager.persist(new Company("CompanyQueryTests 2"));
		other.setIndustry("핀테크");
		Job applied = job(ApplicationStatus.APPLIED);
		applied.setAppliedDate(LocalDate.of(2026, 12, 1));
		applied.setFirstResponseDate(LocalDate.of(2026, 12, 5));
		applied.setSalary(SalaryCurrency.KRW, 50L, 60L);
		Job interviewing = job(ApplicationStatus.INTERVIEWING);
		interviewing.setAppliedDate(LocalDate.of(2026, 12, 1));
		interviewing.setFirstResponseDate(LocalDate.of(2026, 12, 6));
		Job saved = job(ApplicationStatus.SAVED);
		saved.setDeadline(LocalDateTime.of(2999, 1, 10, 18, 0));
		job(ApplicationStatus.REJECTED).archive(Instant.now());
		entityManager.flush();
		String today = LocalDate.now().toString();

		CsvFile file = companyService.export(List.of(other.getId(), -1L, company.getId()));

		assertThat(file.rowCount()).isEqualTo(2);
		assertThat(file.text().lines()).containsExactly(
				"\uFEFF회사,업종,전체 공고(보관 포함),진행 중,저장,지원 완료,면접 진행,오퍼,불합격,지원 취소,평균 응답(일),연봉 최소,"
						+ "연봉 최대,통화,가까운 마감일,최근 활동일,등록일",
				"CompanyQueryTests 2,핀테크,0,0,0,0,0,0,0,0,,,,,," + today + "," + today,
				"CompanyQueryTests,,4,2,1,1,1,0,0,0,4.5,50,60,KRW,2999-01-10," + today + "," + today);
	}

	@Test
	void countsArchivedJobsOnlyInTheTotal() {
		job(ApplicationStatus.INTERVIEWING);
		job(ApplicationStatus.APPLIED);
		job(ApplicationStatus.APPLIED);
		job(ApplicationStatus.APPLIED).archive(Instant.now());

		CompanySummaryResponse summary = summary();

		assertThat(summary.jobCount()).isEqualTo(4);
		assertThat(summary.statusCounts())
				.isEqualTo(Map.of(ApplicationStatus.INTERVIEWING, 1L, ApplicationStatus.APPLIED, 2L));
	}

	@Test
	void findsTheNearestDeadlineThatIsStillOpen() {
		LocalDateTime now = LocalDateTime.now().truncatedTo(ChronoUnit.MINUTES);
		job(ApplicationStatus.SAVED).setDeadline(now.minusDays(1));
		job(ApplicationStatus.APPLIED).setDeadline(now.plusDays(1));
		Job archived = job(ApplicationStatus.SAVED);
		archived.setDeadline(now.plusDays(2));
		archived.archive(Instant.now());
		job(ApplicationStatus.SAVED).setDeadline(now.plusDays(4));
		job(ApplicationStatus.SAVED).setDeadline(now.plusDays(3));
		job(ApplicationStatus.SAVED);

		assertThat(summary().nearestDeadline()).isEqualTo(now.plusDays(3));
	}

	@Test
	void showsTheRangeOfAllSalaries() {
		job(ApplicationStatus.SAVED).setSalary(SalaryCurrency.KRW, 50L, 60L);
		job(ApplicationStatus.SAVED).setSalary(SalaryCurrency.KRW, 70L, null);
		job(ApplicationStatus.SAVED).setSalary(SalaryCurrency.KRW, null, 40L);
		job(ApplicationStatus.SAVED);

		assertSalary(SalaryCurrency.KRW, 40L, 70L);
	}

	@Test
	void keepsASalaryWithoutAnUpperLimitOpen() {
		job(ApplicationStatus.SAVED).setSalary(SalaryCurrency.KRW, 50L, null);
		job(ApplicationStatus.SAVED).setSalary(SalaryCurrency.KRW, 70L, null);

		assertSalary(SalaryCurrency.KRW, 50L, null);
	}

	@Test
	void showsTheSalaryInTheCurrencyOfMostJobs() {
		job(ApplicationStatus.SAVED).setSalary(SalaryCurrency.KRW, 50L, 60L);
		job(ApplicationStatus.SAVED).setSalary(SalaryCurrency.USD, 5L, 6L);
		assertSalary(SalaryCurrency.KRW, 50L, 60L);

		job(ApplicationStatus.SAVED).setSalary(SalaryCurrency.USD, 7L, 8L);
		assertSalary(SalaryCurrency.USD, 5L, 8L);
	}

	@Test
	void addsUpTheDaysUntilTheFirstResponse() {
		LocalDate day = LocalDate.of(2026, 12, 1);
		answered(day, day.plusDays(4));
		answered(day, day.plusDays(5)).archive(Instant.now());
		answered(day, null);
		answered(null, day);
		answered(day, day.minusDays(1));

		assertThat(summary().responseCount()).isEqualTo(2);
		assertThat(summary().responseDays()).isEqualTo(9);
	}

	@ParameterizedTest
	@ValueSource(strings = { "company", "jobs", "interviews", "notes" })
	void findsTheLastActivityInEveryTable(String table) {
		Job job = job(ApplicationStatus.SAVED);
		entityManager.persist(new Interview(job, LocalDateTime.of(2999, 1, 1, 9, 0), "면접"));
		entityManager.persist(new Note(job, "메모"));
		ageEverything(job);
		assertThat(summary().lastActivityAt()).isEqualTo(LONG_AGO);

		String column = switch (table) {
			case "company" -> "id = " + company.getId();
			case "jobs" -> "id = " + job.getId();
			default -> "job_id = " + job.getId();
		};
		entityManager.getEntityManager()
				.createNativeQuery("UPDATE " + table + " SET updated_at = :time WHERE " + column)
				.setParameter("time", LATER).executeUpdate();

		assertThat(summary().lastActivityAt()).isEqualTo(LATER);
	}

	@Test
	void takesChangingOnlyTheInterviewersAsActivity() {
		Job job = job(ApplicationStatus.SAVED);
		Long id = interviewService.create(interview(job, "김서연"), null).id();
		ageEverything(job);

		interviewService.update(id, interview(job, "박도현"));

		assertThat(summary().lastActivityAt()).isAfter(LATER);
	}

	private void ageEverything(Job job) {
		entityManager.flush();
		for (String update : List.of("company SET updated_at = :time WHERE id = " + company.getId(),
				"jobs SET updated_at = :time WHERE id = " + job.getId(),
				"interviews SET updated_at = :time WHERE job_id = " + job.getId(),
				"notes SET updated_at = :time WHERE job_id = " + job.getId())) {
			entityManager.getEntityManager().createNativeQuery("UPDATE " + update).setParameter("time", LONG_AGO)
					.executeUpdate();
		}
		entityManager.clear();
	}

	private static InterviewRequest interview(Job job, String interviewer) {
		return new InterviewRequest(job.getId(), InterviewType.TECHNICAL, "면접", null, null,
				LocalDateTime.of(2999, 1, 1, 9, 0), ZoneId.of("Asia/Seoul"), 60, InterviewFormat.VIDEO, null, null,
				List.of(new InterviewerDto(interviewer, null)), null, null, null, null, null);
	}

	private void assertSalary(SalaryCurrency currency, Long min, Long max) {
		CompanySummaryResponse summary = summary();
		assertThat(summary.salaryCurrency()).isEqualTo(currency);
		assertThat(summary.salaryMin()).isEqualTo(min);
		assertThat(summary.salaryMax()).isEqualTo(max);
	}

	private CompanySummaryResponse summary() {
		entityManager.flush();
		entityManager.clear();
		return companyService.findById(company.getId());
	}

	private Job answered(LocalDate appliedDate, LocalDate firstResponseDate) {
		Job job = job(ApplicationStatus.REJECTED);
		job.setAppliedDate(appliedDate);
		job.setFirstResponseDate(firstResponseDate);
		return job;
	}

	private Job job(ApplicationStatus status) {
		Job job = new Job(company, "Developer");
		job.setAppliedStatus(status);
		return entityManager.persist(job);
	}
}
