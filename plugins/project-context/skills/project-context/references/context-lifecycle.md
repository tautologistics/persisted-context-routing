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

Do not keep every task disposition in one growing file. Prefer a small `tasks.md` router that links to disposition files:

- `tasks/current.md` for open, in-progress, and soon actionable tasks.
- `tasks/deferred.md` for valid but postponed work.
- `tasks/completed.md` for completed, cancelled, rejected, superseded, and accepted-as-is items that still matter.

If `tasks/completed.md` becomes mostly historical noise, compact it aggressively or split it by time period or domain, then keep only the split-file links and a short synthesis in `tasks.md`.

Open questions should eventually become answers, tasks, deferred work, or explicit non-issues.

## File Back Pressure

Context files should push back against monolithic growth. A file may start flat when the project is small. Split it when it starts requiring agents to read unrelated material, when terminal history crowds out active context, when multiple sections grow independently, or when the file is functioning as several files with headings.

Use the original file as a hub when a subject grows. The hub should keep a short preamble or contextual description, preserve the current synthesis that is almost always useful, and explain what each breakout file contains and why an agent would read it. Put detailed material in a same-named subdirectory or an already established domain directory.

Common splits:

- `current.md` stays a concise state router; move active work, blockers, recent changes, and next steps into `current/` subfiles when those sections grow independently.
- `tasks.md` stays a task router; move tasks into disposition files under `tasks/`.
- A large topic file keeps the current approach and routing links; move deep implementation detail, experiments, or decision history into focused topic subfiles.

Approximate warning signs are a file over 150-250 lines, a file with sections that are rarely needed together, or a file where completed/obsolete material is longer than active guidance. These are judgment triggers, not hard limits.

When splitting an existing file:

1. Keep the original filename as the stable entry point.
2. Add a short preamble describing the subject and routing criteria.
3. Move independently useful sections into breakout files.
4. Replace moved sections with links and one-line descriptions.
5. Update `.context/INDEX.md` only when the top-level routing surface changes.
6. Preserve relative links and important rationale during the move.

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
- Replace oversized top-level files with routing summaries plus focused subfiles when that improves retrieval precision.

## Validation

When validating `.context/`, check for:

- Index entries pointing to missing files.
- Context files not reachable from the index.
- Active decisions that contradict each other.
- Superseded decisions still presented as authoritative.
- Completed tasks listed as next actions.
- Disposition-specific tasks still accumulating in a monolithic `tasks.md`.
- Large top-level files that should be routers but contain unrelated detail.
- Open questions that have already been answered.
- Non-goals contradicted by open tasks.
