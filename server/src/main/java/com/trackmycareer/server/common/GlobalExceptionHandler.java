package com.trackmycareer.server.common;

import java.lang.reflect.RecordComponent;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Stream;

import jakarta.validation.Validator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.TypeMismatchException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;
import org.springframework.web.servlet.resource.NoResourceFoundException;
import tools.jackson.core.JacksonException;
import tools.jackson.core.exc.InputCoercionException;
import tools.jackson.databind.exc.InvalidFormatException;
import tools.jackson.databind.exc.MismatchedInputException;

/**
 * Turns every error into a {@link ProblemDetail} whose Korean {@code detail} explains the reason. Errors about specific
 * fields also have an {@code errors} object that maps each field to its message.
 */
@Slf4j
@RestControllerAdvice
@RequiredArgsConstructor
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

	private final Validator validator;

	@ExceptionHandler
	ResponseEntity<Object> handleNotFound(ResourceNotFoundException ex, WebRequest request) {
		return respond(ex, ex.getMessage(), new HttpHeaders(), HttpStatus.NOT_FOUND, request);
	}

	@ExceptionHandler
	ResponseEntity<Object> handleBadRequest(BadRequestException ex, WebRequest request) {
		return respond(ex, ex.getMessage(), new HttpHeaders(), HttpStatus.BAD_REQUEST, request);
	}

	@ExceptionHandler
	ResponseEntity<Object> handleConflict(ConflictException ex, WebRequest request) {
		return respond(ex, ex.getMessage(), new HttpHeaders(), HttpStatus.CONFLICT, request);
	}

	@ExceptionHandler
	ResponseEntity<Object> handleUnexpected(Exception ex, WebRequest request) {
		log.error("Unexpected error", ex);
		return handleExceptionInternal(ex, null, new HttpHeaders(), HttpStatus.INTERNAL_SERVER_ERROR, request);
	}

	@Override
	protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex,
			HttpHeaders headers, HttpStatusCode status, WebRequest request) {
		Map<String, String> found = new LinkedHashMap<>();
		boolean unreadable = false;
		for (FieldError error : ex.getBindingResult().getFieldErrors()) {
			unreadable |= error.isBindingFailure();
			found.putIfAbsent(error.getField(), toMessage(error));
		}
		Class<?> type = ex.getParameter().getParameterType();
		if (unreadable) {
			// Spring skips validation when a value cannot be converted, so check the readable fields here.
			addConstraintErrors(type, ex, found);
		}
		Map<String, String> errors = inDeclarationOrder(type, found);
		String detail = "입력값을 확인해 주세요. " + String.join(" ", errors.values());
		return respondWithErrors(ex, detail, errors, headers, status, request);
	}

	@Override
	protected ResponseEntity<Object> handleHttpMessageNotReadable(HttpMessageNotReadableException ex,
			HttpHeaders headers, HttpStatusCode status, WebRequest request) {
		if (ex.getCause() instanceof JacksonException cause) {
			String field = toField(cause);
			String message = switch (cause) {
				case InvalidFormatException invalid ->
					ErrorMessages.unreadable(field, invalid.getTargetType(), invalid.getValue());
				case InputCoercionException ignored -> ErrorMessages.unreadable(field, Number.class, null);
				case MismatchedInputException mismatched ->
					ErrorMessages.unreadable(field, mismatched.getTargetType(), null);
				default -> null;
			};
			if (message != null && !field.isEmpty()) {
				return respondWithErrors(ex, message, Map.of(field, message), headers, status, request);
			}
			return respond(ex, "요청 본문의 JSON 형식이 올바르지 않습니다.", headers, status, request);
		}
		return respond(ex, "요청 본문이 비어 있습니다.", headers, status, request);
	}

	@Override
	protected ResponseEntity<Object> handleTypeMismatch(TypeMismatchException ex, HttpHeaders headers,
			HttpStatusCode status, WebRequest request) {
		String name = (ex instanceof MethodArgumentTypeMismatchException argument) ? argument.getName()
				: ex.getPropertyName();
		return respond(ex, ErrorMessages.unreadable(name, ex.getRequiredType(), ex.getValue()), headers, status,
				request);
	}

	@Override
	protected ResponseEntity<Object> handleMissingServletRequestParameter(MissingServletRequestParameterException ex,
			HttpHeaders headers, HttpStatusCode status, WebRequest request) {
		return respond(ex, "필수 항목이 빠졌습니다: " + ex.getParameterName(), headers, status, request);
	}

	@Override
	protected ResponseEntity<Object> handleHttpRequestMethodNotSupported(HttpRequestMethodNotSupportedException ex,
			HttpHeaders headers, HttpStatusCode status, WebRequest request) {
		String[] supported = ex.getSupportedMethods();
		String detail = "이 주소는 " + ex.getMethod() + " 요청을 지원하지 않습니다."
				+ ((supported != null) ? " 가능한 방식: " + String.join(", ", supported) : "");
		return respond(ex, detail, headers, status, request);
	}

	@Override
	protected ResponseEntity<Object> handleHttpMediaTypeNotSupported(HttpMediaTypeNotSupportedException ex,
			HttpHeaders headers, HttpStatusCode status, WebRequest request) {
		return respond(ex, "지원하지 않는 Content-Type입니다. application/json으로 보내 주세요.", headers, status,
				request);
	}

	@Override
	protected ResponseEntity<Object> handleNoResourceFoundException(NoResourceFoundException ex, HttpHeaders headers,
			HttpStatusCode status, WebRequest request) {
		String path = ex.getResourcePath();
		return respond(ex, "요청한 주소를 찾을 수 없습니다: " + (path.startsWith("/") ? path : "/" + path), headers,
				status, request);
	}

	// Errors without a message of their own arrive here with a null body.
	@Override
	protected ResponseEntity<Object> handleExceptionInternal(Exception ex, Object body, HttpHeaders headers,
			HttpStatusCode status, WebRequest request) {
		if (body == null) {
			body = problem(status, status.is5xxServerError() ? "서버에서 오류가 발생했습니다. 잠시 후 다시 시도해 주세요."
					: "요청을 처리할 수 없습니다. 요청 내용을 확인해 주세요.");
		}
		return super.handleExceptionInternal(ex, body, headers, status, request);
	}

	private ResponseEntity<Object> respond(Exception ex, String detail, HttpHeaders headers, HttpStatusCode status,
			WebRequest request) {
		return handleExceptionInternal(ex, problem(status, detail), headers, status, request);
	}

	private ResponseEntity<Object> respondWithErrors(Exception ex, String detail, Map<String, String> errors,
			HttpHeaders headers, HttpStatusCode status, WebRequest request) {
		ProblemDetail problem = problem(status, detail);
		problem.setProperty("errors", errors);
		return handleExceptionInternal(ex, problem, headers, status, request);
	}

	private static ProblemDetail problem(HttpStatusCode status, String detail) {
		ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
		problem.setTitle(ErrorMessages.title(status));
		return problem;
	}

	private static String toMessage(FieldError error) {
		if (!error.isBindingFailure()) {
			return error.getDefaultMessage();
		}
		Class<?> type = error.contains(TypeMismatchException.class)
				? error.unwrap(TypeMismatchException.class).getRequiredType() : null;
		return ErrorMessages.unreadable(error.getField(), type, error.getRejectedValue());
	}

	private void addConstraintErrors(Class<?> type, MethodArgumentNotValidException ex, Map<String, String> errors) {
		if (!type.isRecord()) {
			return;
		}
		for (RecordComponent component : type.getRecordComponents()) {
			String field = component.getName();
			Object value = ex.getBindingResult().getFieldValue(field);
			if (!errors.containsKey(field) && value != null) {
				validator.validateValue(type, field, value).stream().findFirst()
						.ifPresent((violation) -> errors.put(field, violation.getMessage()));
			}
		}
	}

	private static Map<String, String> inDeclarationOrder(Class<?> type, Map<String, String> errors) {
		if (!type.isRecord()) {
			return errors;
		}
		Map<String, String> ordered = new LinkedHashMap<>();
		Stream.of(type.getRecordComponents()).map(RecordComponent::getName).filter(errors::containsKey)
				.forEach((field) -> ordered.put(field, errors.get(field)));
		errors.forEach(ordered::putIfAbsent);
		return ordered;
	}

	private static String toField(JacksonException ex) {
		List<String> names = ex.getPath().stream().map(JacksonException.Reference::getPropertyName)
				.filter(Objects::nonNull).toList();
		return String.join(".", names);
	}
}
