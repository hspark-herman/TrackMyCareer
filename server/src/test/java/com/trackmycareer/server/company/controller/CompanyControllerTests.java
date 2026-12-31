package com.trackmycareer.server.company.controller;

import java.util.List;

import com.trackmycareer.server.common.ConflictException;
import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.company.dto.CompanyRequest;
import com.trackmycareer.server.company.dto.CompanyResponse;
import com.trackmycareer.server.company.dto.CompanySummaryResponse;
import com.trackmycareer.server.company.service.CompanyService;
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

	@Autowired
	private MockMvcTester mvc;

	@MockitoBean
	private CompanyService companyService;

	@Test
	void listsCompanies() {
		given(companyService.findAll()).willReturn(List.of(new CompanySummaryResponse(1L, "Acme", null, "Tools", 3)));

		assertThat(mvc.get().uri("/api/companies")).hasStatusOk().bodyJson()
				.isStrictlyEqualTo("[{\"id\":1,\"companyName\":\"Acme\",\"industry\":null,\"about\":\"Tools\",\"jobCount\":3}]");
	}

	@Test
	void getsCompany() {
		given(companyService.findById(1L)).willReturn(new CompanyResponse(1L, "Acme", null, null));

		assertThat(mvc.get().uri("/api/companies/1")).hasStatusOk().bodyJson()
				.isStrictlyEqualTo("{\"id\":1,\"companyName\":\"Acme\",\"industry\":null,\"about\":null}");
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
