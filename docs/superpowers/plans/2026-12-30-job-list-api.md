# Job List API Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** List jobs with search, status filter, sorting, and pagination.

**Architecture:** `JobSearchRequest` binds and validates the query parameters. `JobRepository.search` is one JPQL query with an `EXISTS` subquery on notes. `common/PageResponse` is the reusable page format.

**Tech Stack:** Java 21, Spring Boot 4, Spring Data JPA, JUnit Jupiter, AssertJ, Mockito

**Spec:** `docs/superpowers/specs/2026-12-30-job-list-api-design.md`

## Global Constraints
- Follow the server layers and conventions in `CLAUDE.md`. No schema change.

## Review Focus
- Several matching notes: the job appears once and the total is right.
- Search text containing `%` or `_`: matched literally.
- Descending deadline: jobs without a deadline still come last.
- Equal deadlines across pages: no job repeated or skipped.
- Empty parameters from an untouched form: treated as not given.

### Task 1: Search query and service
**Files:** `job/dto/{JobSearchRequest,JobSummaryResponse}`, `common/PageResponse`, `JobRepository`, `JobService`; tests `JobSearchTests`, `JobServiceTests`

**Produces:** `PageResponse<JobSummaryResponse> search(JobSearchRequest)`

- [ ] Write the failing tests, run them, implement, and run them again

### Task 2: Endpoint
**Files:** `JobController`; test `JobControllerTests`

- [ ] Write the failing tests, run them, implement, and run them again
- [ ] Run all tests, then call the endpoint over HTTP against PostgreSQL
