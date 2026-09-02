# Current Tasks

Use this file for open, in-progress, blocked, and soon actionable context-level tasks.

## Open

### AO-021 - Add Child Prompt Compiler

Create a reusable prompt template or compiler that turns a launch directive into a child task prompt: objective, scope, routed context boundary, selected abstract profile, verification, escalation, and durable persistence instructions, without duplicating concrete model/effort metadata that rides through launch controls, and with fallback disclosure when launch controls are unavailable. Must be portable across Codex and Claude Code.

Dependencies: AO-014 through AO-020.

Priority: P1. Full launch-enforcement backlog: `.context/topics/adaptive-orchestration/launch-enforcement.md`.

## Recently Completed

- AO-020 - Added the versioned runtime mapping schema (`references/runtime-mapping-schema.md`, schema version 1), conforming blocks in the Codex and Claude Code launch mappings, and `scripts/verify-runtime-mapping-schema.mjs` with negative self-tests proving missing tier/effort/fallback/refresh-metadata each fail validation before launch.

## In Progress

- None currently.

## Blocked

- None currently.
