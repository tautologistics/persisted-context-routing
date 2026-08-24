# Decisions

Use this file for durable decisions that affect future implementation or planning. Do not record routine code churn.

## DEC-001 - Initial Context Store

Status: active
Date: YYYY-MM-DD

### Decision

Use Markdown files in `.context/` as the initial durable project context store.

### Rationale

Markdown is inspectable, editable, versionable, and sufficient before introducing transactional storage.

### Consequences

- Agents must route through `.context/INDEX.md`.
- Concurrent edits need care because the filesystem implementation is not transactional.

### Related Context

- INDEX.md
