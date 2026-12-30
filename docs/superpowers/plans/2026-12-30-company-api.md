# Company CRUD API Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create, read, update, and delete companies through `/api/companies`.

**Architecture:** `CompanyController -> CompanyService -> CompanyRepository`, with record DTOs in `company/dto`. The service throws exceptions from `common`, and one handler there turns them into `ProblemDetail` responses.

**Tech Stack:** Java 21, Spring Boot 4, Lombok, Jakarta Validation, JUnit Jupiter, AssertJ, Mockito

**Spec:** `docs/superpowers/specs/2026-12-30-company-api-design.md`

## Global Constraints
- Follow the server layers and conventions in `CLAUDE.md`. No schema change.
- `companyName`: required, trimmed, at most 255 characters. `about`: optional.

## Review Focus
- Changing only the case of a company's own name: succeeds.
- Name with surrounding spaces: trimmed before validation and the duplicate check.
- Two simultaneous requests with the same name: 409 from the database constraint, not 500.
- A job added while its company is being deleted: 409, not 500.
- Malformed JSON or a non-numeric id: 400.

### Task 1: Service
**Files:** `pom.xml`, `common/{ResourceNotFoundException,ConflictException}`, `company/dto/{CompanyRequest,CompanyResponse}`, `CompanyRepository`, `CompanyService`, `JobRepository`; test `CompanyServiceTests`

**Produces:** `List<CompanyResponse> findAll()`, `CompanyResponse findById(Long)`, `CompanyResponse create(CompanyRequest)`, `CompanyResponse update(Long, CompanyRequest)`, `void delete(Long)`

- [x] Write the failing unit tests, run them, implement, and run them again

### Task 2: Controller and error handling
**Files:** `CompanyController`, `common/GlobalExceptionHandler`; test `CompanyControllerTests`

- [x] Write the failing `@WebMvcTest` tests, run them, implement, and run them again
- [x] Run all tests and check the queries against PostgreSQL
