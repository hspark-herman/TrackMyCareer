# Interview and Note CRUD API Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Manage a job's interviews and notes through `/api/interviews` and `/api/notes`.

**Architecture:** Same layers as `job`. Create and update use separate request records, because only create takes `jobId`. Services look jobs up through `JobRepository`.

**Tech Stack:** Java 21, Spring Boot 4, Lombok, Jakarta Validation, JUnit Jupiter, AssertJ, Mockito

**Spec:** `docs/superpowers/specs/2026-12-30-interview-note-api-design.md`

## Global Constraints
- Follow the server layers and conventions in `CLAUDE.md`. No schema change.

## Review Focus
- `jobId` sent on update: ignored, the entry stays with its job.
- Listing entries of an unknown job: 404, not an empty list.
- Note with line breaks and surrounding spaces: stored unchanged.
- Blank interview type from an empty form field: saved as none.
- Two interviews on the same date: stable order.

### Task 1: Interviews
**Files:** `interview/dto/{InterviewCreateRequest,InterviewUpdateRequest,InterviewResponse}`, `InterviewRepository`, `InterviewService`, `InterviewController`; tests `InterviewServiceTests`, `InterviewControllerTests`

- [x] Write the failing tests, run them, implement, and run them again

### Task 2: Notes
**Files:** `note/dto/{NoteCreateRequest,NoteUpdateRequest,NoteResponse}`, `NoteRepository`, `NoteService`, `NoteController`; tests `NoteServiceTests`, `NoteControllerTests`

- [x] Write the failing tests, run them, implement, and run them again
- [x] Run all tests, then call the endpoints over HTTP against PostgreSQL
