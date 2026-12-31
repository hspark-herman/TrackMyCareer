package com.trackmycareer.server.job.dto;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;

/**
 * The lowest salary is not above the highest. The error belongs to {@code salaryMax}.
 */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = SalaryInOrder.Validator.class)
@interface SalaryInOrder {

	String message() default "최대 연봉은 최소 연봉보다 크거나 같아야 합니다.";

	Class<?>[] groups() default {};

	Class<? extends Payload>[] payload() default {};

	class Validator implements ConstraintValidator<SalaryInOrder, JobRequest> {

		@Override
		public boolean isValid(JobRequest request, ConstraintValidatorContext context) {
			if (request.salaryMin() == null || request.salaryMax() == null
					|| request.salaryMin() <= request.salaryMax()) {
				return true;
			}
			context.disableDefaultConstraintViolation();
			context.buildConstraintViolationWithTemplate(context.getDefaultConstraintMessageTemplate())
					.addPropertyNode("salaryMax").addConstraintViolation();
			return false;
		}
	}
}
