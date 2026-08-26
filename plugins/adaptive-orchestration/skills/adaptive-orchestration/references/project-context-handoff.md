# Project Context Handoff

Use this reference when adaptive orchestration needs persisted project knowledge before assessment or needs to return durable outcomes after execution.

This handoff is behavior-level and runtime portable. It may be implemented by skill instructions, CLI commands, MCP tools, app actions, or in-process wrappers. The `.context/` file topology is not part of the orchestration contract; any file paths, headings, or excerpts returned by `project-context` are routing references for the current project state, not stable integration boundaries.

## Pre-Assessment Context Resolution

Before selecting an `execution_profile`, build a concise task descriptor:

- objective: the user-visible goal;
- scope: repository, package, feature, document, or subsystem boundaries;
- anchors: paths, symbols, issue IDs, plans, or artifacts mentioned by the user;
- constraints: user instructions, compatibility requirements, non-goals, deadlines, approvals, or risk limits;
- output_intent: implementation, debugging, review, planning, docs, research, validation, handoff, or explanation;
- context_budget: optional cap or preference for persisted context volume.

Then request only the minimum durable context that could materially affect the task:

```text
project-context.resolve_context(task_descriptor) -> context_manifest
```

Use the returned manifest as the context boundary for assessment. The manifest can include:

- task-relevant durable facts and synthesis;
- selected references with routing rationale;
- active decisions, non-goals, blockers, issues, and open questions;
- current tasks or next actions that constrain execution;
- omitted nearby context that was deliberately skipped;
- missing, ambiguous, or contradictory context that may require escalation.

Do not bypass the manifest by loading all project context by default. Load referenced files or sections only when they could change the execution profile, prevent a repeated mistake, clarify current state, or satisfy explicit user anchors.

## Assessment Use

Adaptive orchestration owns the execution decision. After context resolution, assess complexity, consequence, ambiguity, scope, reversibility, verification availability, and context volume. Produce an abstract `execution_profile` using `references/policy.md`.

`project-context` does not choose model tier, reasoning effort, delegation, escalation, provider mappings, or verification strategy. If the manifest exposes contradictions or material missing context, reflect that in `ambiguity`, `context_policy`, and `escalation_policy`.

## Persistence Handoff

After execution, return only durable updates:

```text
project-context.persist_updates(durable_updates) -> update_result
```

Supported durable update types are limited to:

- `finding`: a discovery that should change future reasoning;
- `decision`: a new, changed, superseded, rejected, or proposed decision;
- `issue`: a durable problem, limitation, risk, or accepted issue;
- `action`: an open, completed, blocked, deferred, cancelled, rejected, superseded, or accepted-as-is task;
- `non_goal`: an intentional omission or boundary;
- `current_state`: a material change to working state, blockers, recent changes, or next steps;
- `question`: an open question that materially affects future work.

Each durable update should include concise content, evidence or rationale, and a destination hint when known. Discard raw transcripts, exploratory notes, routine command logs, per-turn routing logs, and provider telemetry unless a synthesized fact from them changes future project reasoning.

## Compatibility Rules

- Keep shared skill frontmatter and core policy portable across Codex and Claude Code.
- Keep exact provider model names, runtime flags, transport metadata, and service-specific mappings out of this handoff and the core policy.
- Degrade unsupported runtime capabilities to explicit guidance rather than treating the profile as unenforceable.
- Preserve the responsibility boundary: adaptive orchestration requests and returns durable project knowledge; `project-context` owns routing, synthesis, persistence, compaction, and reference validation.
