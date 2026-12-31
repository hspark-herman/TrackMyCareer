package com.trackmycareer.server.company.service;

import java.util.List;
import java.util.Optional;

import com.trackmycareer.server.common.ConflictException;
import com.trackmycareer.server.common.ResourceNotFoundException;
import com.trackmycareer.server.company.domain.Company;
import com.trackmycareer.server.company.dto.CompanyRequest;
import com.trackmycareer.server.company.dto.CompanyResponse;
import com.trackmycareer.server.company.dto.CompanySummaryResponse;
import com.trackmycareer.server.company.repository.CompanyRepository;
import com.trackmycareer.server.job.repository.JobRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class CompanyServiceTests {

	@Mock
	private CompanyRepository companyRepository;

	@Mock
	private JobRepository jobRepository;

	@InjectMocks
	private CompanyService companyService;

	@Test
	void findAllReturnsCompaniesInRepositoryOrderWithTheirJobCounts() {
		JobRepository.CompanyCount count = mock(JobRepository.CompanyCount.class);
		given(count.getCompanyId()).willReturn(1L);
		given(count.getCount()).willReturn(4L);
		given(jobRepository.countByCompany()).willReturn(List.of(count));
		given(companyRepository.findAllByOrderByCompanyNameAsc())
				.willReturn(List.of(company(2L, "Acme", null), company(1L, "Globex", "Energy")));

		assertThat(companyService.findAll()).containsExactly(
				new CompanySummaryResponse(2L, "Acme", null, null, 0),
				new CompanySummaryResponse(1L, "Globex", null, "Energy", 4));
	}

	@Test
	void findByIdReturnsCompany() {
		given(companyRepository.findById(1L)).willReturn(Optional.of(company(1L, "Acme", "Tools")));

		assertThat(companyService.findById(1L)).isEqualTo(new CompanyResponse(1L, "Acme", null, "Tools"));
	}

	@Test
	void findByIdThrowsWhenMissing() {
		given(companyRepository.findById(1L)).willReturn(Optional.empty());

		assertThatExceptionOfType(ResourceNotFoundException.class).isThrownBy(() -> companyService.findById(1L));
	}

	@Test
	void createSavesTrimmedNameAndAbout() {
		given(companyRepository.existsByCompanyNameIgnoreCase("Acme")).willReturn(false);
		given(companyRepository.saveAndFlush(any(Company.class))).willAnswer((invocation) -> {
			Company saved = invocation.getArgument(0);
			ReflectionTestUtils.setField(saved, "id", 1L);
			return saved;
		});

		CompanyResponse response = companyService.create(new CompanyRequest("  Acme ", " Software ", "Tools"));

		assertThat(response).isEqualTo(new CompanyResponse(1L, "Acme", "Software", "Tools"));
	}

	@Test
	void createThrowsWhenNameExists() {
		given(companyRepository.existsByCompanyNameIgnoreCase("acme")).willReturn(true);

		assertThatExceptionOfType(ConflictException.class)
				.isThrownBy(() -> companyService.create(new CompanyRequest("acme", null, null)));
		verify(companyRepository, never()).saveAndFlush(any());
	}

	@Test
	void createThrowsConflictWhenAnotherRequestSavedTheNameFirst() {
		given(companyRepository.saveAndFlush(any(Company.class)))
				.willThrow(new DataIntegrityViolationException("uq_company_company_name"));

		assertThatExceptionOfType(ConflictException.class)
				.isThrownBy(() -> companyService.create(new CompanyRequest("Acme", null, null)));
	}

	@Test
	void updateReplacesNameAndAbout() {
		Company company = company(1L, "acme", "Tools");
		given(companyRepository.findById(1L)).willReturn(Optional.of(company));
		given(companyRepository.existsByCompanyNameIgnoreCaseAndIdNot("Acme", 1L)).willReturn(false);
		given(companyRepository.saveAndFlush(company)).willReturn(company);

		assertThat(companyService.update(1L, new CompanyRequest("Acme", null, null)))
				.isEqualTo(new CompanyResponse(1L, "Acme", null, null));
	}

	@Test
	void updateThrowsWhenAnotherCompanyHasTheName() {
		Company company = company(1L, "Acme", null);
		given(companyRepository.findById(1L)).willReturn(Optional.of(company));
		given(companyRepository.existsByCompanyNameIgnoreCaseAndIdNot("Globex", 1L)).willReturn(true);

		assertThatExceptionOfType(ConflictException.class)
				.isThrownBy(() -> companyService.update(1L, new CompanyRequest("Globex", null, null)));
		assertThat(company.getCompanyName()).isEqualTo("Acme");
	}

	@Test
	void updateThrowsWhenMissing() {
		given(companyRepository.findById(1L)).willReturn(Optional.empty());

		assertThatExceptionOfType(ResourceNotFoundException.class)
				.isThrownBy(() -> companyService.update(1L, new CompanyRequest("Acme", null, null)));
	}

	@Test
	void deleteRemovesCompanyWithoutJobs() {
		Company company = company(1L, "Acme", null);
		given(companyRepository.findById(1L)).willReturn(Optional.of(company));
		given(jobRepository.existsByCompanyId(1L)).willReturn(false);

		companyService.delete(1L);

		verify(companyRepository).delete(company);
	}

	@Test
	void deleteThrowsWhenCompanyHasJobs() {
		given(companyRepository.findById(1L)).willReturn(Optional.of(company(1L, "Acme", null)));
		given(jobRepository.existsByCompanyId(1L)).willReturn(true);

		assertThatExceptionOfType(ConflictException.class).isThrownBy(() -> companyService.delete(1L));
		verify(companyRepository, never()).delete(any());
	}

	@Test
	void deleteThrowsConflictWhenAJobWasAddedMeanwhile() {
		given(companyRepository.findById(1L)).willReturn(Optional.of(company(1L, "Acme", null)));
		willThrow(new DataIntegrityViolationException("fk_jobs_company")).given(companyRepository).flush();

		assertThatExceptionOfType(ConflictException.class).isThrownBy(() -> companyService.delete(1L));
	}

	@Test
	void deleteThrowsWhenMissing() {
		given(companyRepository.findById(1L)).willReturn(Optional.empty());

		assertThatExceptionOfType(ResourceNotFoundException.class).isThrownBy(() -> companyService.delete(1L));
	}

	private static Company company(Long id, String name, String about) {
		Company company = new Company(name);
		company.setAbout(about);
		ReflectionTestUtils.setField(company, "id", id);
		return company;
	}
}
