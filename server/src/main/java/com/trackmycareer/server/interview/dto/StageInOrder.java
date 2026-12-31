package com.trackmycareer.server.interview.dto;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;

/**
 * The stage is one of the stages, or both are left out. The error belongs to {@code stage}.
 */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = StageInOrder.Validator.class)
@interface StageInOrder {

	String message() default "단계는 1부터 전체 단계 수까지 고를 수 있습니다.";

	Class<?>[] groups() default {};

	Class<? extends Payload>[] payload() default {};

	class Validator implements ConstraintValidator<StageInOrder, InterviewRequest> {

		@Override
		public boolean isValid(InterviewRequest request, ConstraintValidatorContext context) {
			Integer stage = request.stage();
			Integer total = request.stageTotal();
			if ((stage == null) ? total == null : total != null && stage >= 1 && stage <= total) {
				return true;
			}
			context.disableDefaultConstraintViolation();
			context.buildConstraintViolationWithTemplate(context.getDefaultConstraintMessageTemplate())
					.addPropertyNode("stage").addConstraintViolation();
			return false;
		}
	}
}
