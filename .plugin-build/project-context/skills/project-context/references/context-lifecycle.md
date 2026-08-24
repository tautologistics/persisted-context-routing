# Context Lifecycle

## Durable Knowledge Test

Persist information only when it should change future reasoning. Useful context usually falls into one of these categories:

- Goals and success criteria.
- Current state, blockers, and immediate next actions.
- Active or superseded decisions with rationale.
- Discoveries from implementation, testing, incidents, or experiments.
- Known issues, accepted risks, limitations, and mitigations.
- Non-goals and intentional omissions.
- Deferred work that is valid but postponed.
- Open questions that materially affect future work.

## Synthesis Rules

Context files are materialized project knowledge, not diaries. Replace event sequences with the current state and the rationale that still matters. Keep historical details only when they explain the current design, prevent repeating a rejected approach, or preserve an important tradeoff.

Prefer:

```markdown
## Authentication Architecture

### Current Approach

JWT access tokens with server-side refresh sessions.

### Previous Approach

Stateless refresh tokens were abandoned because revocation could not meet the product requirement.
```

Avoid:

```text
July 17: Tried stateless tokens.
July 18: Changed refresh handling.
July 19: Added server state.
```

## Decisions

Record significant choices as decision entries. Use stable IDs when the project already has a convention; otherwise use the next obvious `DEC-###` value.

Each decision should include:

- Status: `active`, `proposed`, `superseded`, or `rejected`.
- Date.
- Decision.
- Rationale.
- Consequences.
- Related context.

Supersede important decisions instead of silently rewriting them. Mark the old decision as `superseded`, point it at the replacement, and ensure only the replacement is presented as authoritative.

## Tasks And Questions

Tasks should move toward terminal disposition. Use states such as `open`, `in-progress`, `blocked`, `deferred`, `completed`, `cancelled`, `rejected`, `superseded`, and `accepted-as-is`.

Open questions should eventually become answers, tasks, deferred work, or explicit non-issues.

## Subject File Creation

Create a new subject file when:

1. A coherent domain of durable context has emerged.
2. It is likely to be relevant independently from other context.
3. Separating it improves retrieval precision.

Avoid excessively granular files. That only moves the context-routing problem into the index.

## Compaction

Compact context when files become verbose, repetitive, stale, or log-like.

During compaction:

- Remove obsolete implementation detail.
- Merge duplicate discoveries.
- Convert sequences of events into current-state summaries.
- Preserve active rationale and important rejected alternatives.
- Preserve unresolved problems and accepted risks.
- Remove completed tasks that no longer affect reasoning.
- Keep references to authoritative external artifacts.

## Validation

When validating `.context/`, check for:

- Index entries pointing to missing files.
- Context files not reachable from the index.
- Active decisions that contradict each other.
- Superseded decisions still presented as authoritative.
- Completed tasks listed as next actions.
- Open questions that have already been answered.
- Non-goals contradicted by open tasks.
