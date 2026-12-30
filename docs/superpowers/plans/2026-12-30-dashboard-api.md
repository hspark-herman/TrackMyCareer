# Dashboard API Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Return the dashboard cards and the upcoming deadline list from `GET /api/dashboard`.

**Architecture:** `DashboardService` takes the counts from `JobRepository` and the list from `JobService.findUpcomingDeadlines()`, which already owns the conversion to `JobSummaryResponse`. The dashboard has no entity or repository.

**Tech Stack:** Java 21, Spring Boot 4, Spring Data JPA, JUnit Jupiter, AssertJ, Mockito

**Spec:** `docs/superpowers/specs/2026-12-30-dashboard-api-design.md`

## Global Constraints
- Follow the server layers and conventions in `CLAUDE.md`. No schema change.

## Review Focus
- Deadline today and exactly 7 days away: included. Yesterday and 8 days away: not included.
- Applied job with a close deadline: not in the deadline list.
- Rejected job with an applied date: counted in both `totalApplied` and `rejected`.
- `INTERVIEWING` job without an applied date: counted in `interviews` only.
- No jobs at all: zeros and an empty list.

### Task 1: Dashboard
**Files:** `JobRepository`, `JobService`, `dashboard/dto/DashboardResponse`, `dashboard/service/DashboardService`, `dashboard/controller/DashboardController`; tests `JobServiceTests`, `DashboardServiceTests`, `DashboardQueryTests`, `DashboardControllerTests`

- [x] Write the failing tests, run them, implement, and run them again
- [x] Run all tests, then call the endpoint over HTTP against PostgreSQL
