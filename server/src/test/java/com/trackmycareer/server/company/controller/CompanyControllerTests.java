package com.trackmycareer.server.company.controller;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import com.trackmycareer.server.common.ConflictException;
import com.trackmycareer.server.common.CsvFile;
import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.company.dto.CompanyRequest;
import com.trackmycareer.server.company.dto.CompanyResponse;
import com.trackmycareer.server.company.dto.CompanySummaryResponse;
import com.trackmycareer.server.company.service.CompanyService;
import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.domain.SalaryCurrency;
import com.trackmycareer.server.job.service.JobService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

@WebMvcTest(CompanyController.class)
class CompanyControllerTests {

	private static final CompanySummaryResponse SUMMARY = new CompanySummaryResponse(1L, "Acme", null, "Tools",
			Instant.parse("2026-12-01T00:00:00Z"), 3, Map.of(ApplicationStatus.APPLIED, 2L), SalaryCurrency.KRW,
			50_000_000L, null, LocalDateTime.of(2027, 1, 3, 18, 0), Instant.parse("2026-12-30T00:00:00Z"), 2, 9);

	private static final String SUMMARY_JSON = """
			{"id":1,"companyName":"Acme","industry":null,"about":"Tools","createdAt":"2026-12-01T00:00:00Z",
			"jobCount":3,"statusCounts":{"APPLIED":2},"salaryCurrency":"KRW","salaryMin":50000000,"salaryMax":null,
			"nearestDeadline":"2027-01-03T18:00:00","lastActivityAt":"2026-12-30T00:00:00Z",
			"responseCount":2,"responseDays":9}""";

	@Autowired
	private MockMvcTester mvc;

	@MockitoBean
	private CompanyService companyService;

	@MockitoBean
	private JobService jobService;

	@Test
	void exportsTheGivenCompanies() {
		given(companyService.export(List.of(3L, 1L))).willReturn(new CsvFile(2, "회사"));

		MvcTestResult result = mvc.get().uri("/api/companies/export?ids=3,1").exchange();

		assertThat(result).hasStatusOk().hasHeader("X-Row-Count", "2").hasContentType("text/csv;charset=UTF-8");
		assertThat(result).headers().hasHeaderSatisfying("Content-Disposition", (values) -> assertThat(values)
				.singleElement().asString().contains("track-my-career-companies-"));
	}

	@Test
	void requiresTheCompaniesToExport() {
		assertThat(mvc.get().uri("/api/companies/export")).hasStatus(HttpStatus.BAD_REQUEST);
		verifyNoInteractions(companyService);
	}

	@Test
	void listsCompanies() {
		given(companyService.findAll()).willReturn(List.of(SUMMARY));

		assertThat(mvc.get().uri("/api/companies")).hasStatusOk().bodyJson()
				.isStrictlyEqualTo("[" + SUMMARY_JSON + "]");
	}

	@Test
	void getsCompany() {
		given(companyService.findById(1L)).willReturn(SUMMARY);

		assertThat(mvc.get().uri("/api/companies/1")).hasStatusOk().bodyJson().isStrictlyEqualTo(SUMMARY_JSON);
	}

	@Test
	void listsJobsOfCompany() {
		given(jobService.findByCompany(1L)).willReturn(List.of());

		assertThat(mvc.get().uri("/api/companies/1/jobs")).hasStatusOk().bodyJson().isStrictlyEqualTo("[]");
	}

	@Test
	void returnsNotFoundWhenListingJobsOfMissingCompany() {
		given(jobService.findByCompany(9L)).willThrow(new ResourceNotFoundException("Company 9 was not found"));

		assertThat(mvc.get().uri("/api/companies/9/jobs")).hasStatus(HttpStatus.NOT_FOUND);
	}

	@Test
	void returnsProblemDetailWhenCompanyIsMissing() {
		given(companyService.findById(9L)).willThrow(new ResourceNotFoundException("Company 9 was not found"));

		MvcTestResult result = mvc.get().uri("/api/companies/9").exchange();

		assertThat(result).hasStatus(HttpStatus.NOT_FOUND).hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
		assertThat(result).bodyJson().extractingPath("$.detail").isEqualTo("Company 9 was not found");
	}

	@Test
	void returnsBadRequestWhenIdIsNotANumber() {
		assertThat(mvc.get().uri("/api/companies/abc")).hasStatus(HttpStatus.BAD_REQUEST);
	}

	@Test
	void createsCompany() {
		given(companyService.create(new CompanyRequest("Acme", null, "Tools")))
				.willReturn(new CompanyResponse(1L, "Acme", null, "Tools"));

		MvcTestResult result = post("{\"companyName\":\" Acme \",\"about\":\"Tools\"}");

		assertThat(result).hasStatus(HttpStatus.CREATED).hasHeader("Location", "http://localhost/api/companies/1");
		assertThat(result).bodyJson().extractingPath("$.id").isEqualTo(1);
	}

	@ParameterizedTest
	@ValueSource(strings = { "{}", "{\"companyName\":\"   \"}" })
	void rejectsMissingName(String body) {
		MvcTestResult result = post(body);

		assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
		assertThat(result).bodyJson().extractingPath("$.errors.companyName").asString().isNotBlank();
		verifyNoInteractions(companyService);
	}

	@Test
	void limitsNameTo255Characters() {
		String longest = "a".repeat(255);
		given(companyService.create(new CompanyRequest(longest, null, null)))
				.willReturn(new CompanyResponse(1L, longest, null, null));

		assertThat(post("{\"companyName\":\"" + longest + "\"}")).hasStatus(HttpStatus.CREATED);
		assertThat(post("{\"companyName\":\"" + longest + "a\"}")).hasStatus(HttpStatus.BAD_REQUEST);
	}

	@Test
	void rejectsMalformedJson() {
		assertThat(post("{")).hasStatus(HttpStatus.BAD_REQUEST);
	}

	@Test
	void returnsConflictWhenNameExists() {
		given(companyService.create(new CompanyRequest("Acme", null, null)))
				.willThrow(new ConflictException("Company name already exists: Acme"));

		assertThat(post("{\"companyName\":\"Acme\"}")).hasStatus(HttpStatus.CONFLICT);
	}

	@Test
	void updatesCompany() {
		given(companyService.update(1L, new CompanyRequest("Globex", null, null)))
				.willReturn(new CompanyResponse(1L, "Globex", null, null));

		assertThat(mvc.put().uri("/api/companies/1").contentType(MediaType.APPLICATION_JSON)
				.content("{\"companyName\":\"Globex\"}"))
				.hasStatusOk().bodyJson().extractingPath("$.companyName").isEqualTo("Globex");
	}

	@Test
	void rejectsInvalidUpdate() {
		assertThat(mvc.put().uri("/api/companies/1").contentType(MediaType.APPLICATION_JSON).content("{}"))
				.hasStatus(HttpStatus.BAD_REQUEST);
	}

	@Test
	void deletesCompany() {
		assertThat(mvc.delete().uri("/api/companies/1")).hasStatus(HttpStatus.NO_CONTENT);
		verify(companyService).delete(1L);
	}

	@Test
	void returnsConflictWhenDeletingCompanyWithJobs() {
		willThrow(new ConflictException("Company 1 has jobs")).given(companyService).delete(1L);

		assertThat(mvc.delete().uri("/api/companies/1")).hasStatus(HttpStatus.CONFLICT);
	}

	private MvcTestResult post(String body) {
		return mvc.post().uri("/api/companies").contentType(MediaType.APPLICATION_JSON).content(body).exchange();
	}
}
