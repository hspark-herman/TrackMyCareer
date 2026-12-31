package com.trackmycareer.server.job.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

import com.trackmycareer.server.job.domain.ApplicationStatus;
import com.trackmycareer.server.job.domain.SalaryCurrency;
import com.trackmycareer.server.job.domain.WorkType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import jakarta.validation.groups.Default;

@SalaryInOrder
public record JobRequest(
		@NotNull(message = "회사를 선택해 주세요.") Long companyId,
		@NotBlank(message = "공고 제목을 입력해 주세요.")
		@Size(max = 255, message = "공고 제목은 255자까지 입력할 수 있습니다.")
		String jobTitle,
		@Size(max = 255, message = "업무 분야는 255자까지 입력할 수 있습니다.") String team,
		String jobDescription,
		@Pattern(regexp = "(?i)https?://\\S+", message = "공고 URL은 http:// 또는 https://로 시작하고 공백이 없어야 합니다.")
		String jobUrl,
		@NotNull(groups = Update.class, message = "지원 상태를 선택해 주세요.") ApplicationStatus appliedStatus,
		LocalDate appliedDate,
		LocalDateTime deadline,
		String coverLetter,
		@Size(max = 255, message = "이력서 버전은 255자까지 입력할 수 있습니다.") String resumeVersion,
		@Size(max = 255, message = "출처는 255자까지 입력할 수 있습니다.") String source,
		@Size(max = 255, message = "근무지는 255자까지 입력할 수 있습니다.") String location,
		WorkType workType,
		SalaryCurrency salaryCurrency,
		@Min(value = 1, message = "최소 연봉은 1 이상이어야 합니다.")
		@Max(value = MAX_SALARY, message = "최소 연봉이 너무 큽니다.")
		Long salaryMin,
		@Min(value = 1, message = "최대 연봉은 1 이상이어야 합니다.")
		@Max(value = MAX_SALARY, message = "최대 연봉이 너무 큽니다.")
		Long salaryMax) {

	private static final long MAX_SALARY = 1_000_000_000_000L;

	public JobRequest {
		jobTitle = (jobTitle != null) ? jobTitle.strip() : null;
		jobUrl = (jobUrl != null && !jobUrl.isBlank()) ? jobUrl.strip() : null;
		team = (team != null && !team.isBlank()) ? team.strip() : null;
		salaryCurrency = (salaryCurrency != null) ? salaryCurrency : SalaryCurrency.KRW;
	}

	/**
	 * Validation group for updates, which replace the whole job and so need a status.
	 */
	public interface Update extends Default {
	}
}
