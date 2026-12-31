package com.trackmycareer.server.backup.controller;

import com.trackmycareer.server.backup.service.DataDeletionService;
import com.trackmycareer.server.common.BadRequestException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.willThrow;
import static org.mockito.Mockito.verify;

@WebMvcTest(DataController.class)
class DataControllerTests {

	@Autowired
	private MockMvcTester mvc;

	@MockitoBean
	private DataDeletionService dataDeletionService;

	@Test
	void deletesEverythingWithTheConfirmation() {
		assertThat(mvc.delete().uri("/api/data?confirmation={text}", "모두 삭제")).hasStatus(HttpStatus.NO_CONTENT);
		verify(dataDeletionService).deleteAll("모두 삭제");
	}

	@Test
	void explainsAMissingConfirmation() {
		willThrow(new BadRequestException("이유")).given(dataDeletionService).deleteAll(null);

		assertThat(mvc.delete().uri("/api/data")).hasStatus(HttpStatus.BAD_REQUEST).bodyJson()
				.extractingPath("$.detail").isEqualTo("이유");
	}
}
