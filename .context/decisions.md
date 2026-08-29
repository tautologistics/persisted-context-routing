# Decisions

Use this file for durable decisions that affect future implementation or planning. Do not record routine code churn.

## DEC-001 - Use Visible Plugin Source Layout

Status: active
Date: 2026-08-25

### Decision

Keep plugin source in visible conventional directories under `plugins/<plugin-name>/`.

### Rationale

This repository is meant to be referenced as a marketplace. Visible plugin source makes the repository inspectable, avoids confusion from generated build directories, and works for both Codex and Claude Code marketplace flows.

### Consequences

- New plugins should be added as siblings under `plugins/` unless the user explicitly chooses a different packaging model.
- Generated caches and build artifacts should stay out of the repository.
- Marketplace manifests must point to the visible source directories.

### Related Context

- topics/plugin-marketplace.md

## DEC-002 - Keep Project Context And Execution Orchestration Separate

Status: active
Date: 2026-08-25

### Decision

Add adaptive model/context orchestration as a sibling skill or plugin, not as expanded responsibility inside `project-context`.

### Rationale

`project-context` owns durable project knowledge, routing, synthesis, and persistence. Adaptive orchestration owns task assessment, model tier, reasoning effort, delegation, context isolation, escalation, and verification policy. Merging those responsibilities would make `project-context` less portable and less clear.

### Consequences

- `project-context` may gain a narrow integration contract for resolving relevant context and persisting durable findings.
- Adaptive orchestration should query `project-context` for minimal persisted context instead of reading all `.context/` files or owning the context store.
- Provider-specific model names belong in orchestration provider mappings, not in durable project-context behavior.

### Related Context

- topics/adaptive-orchestration.md
- goals.md

## DEC-003 - Use Abstract Execution Profiles For Adaptive Orchestration

Status: active
Date: 2026-08-25

### Decision

The adaptive orchestration MVP should produce an abstract `execution_profile` rather than selecting provider-specific model names in core skill instructions.

### Rationale

The skill needs to guide model selection and reasoning effort while remaining portable across Codex, Claude Code, and runtimes with different enforcement capabilities. Abstract tiers let the skill express policy without coupling shared behavior to current vendor names or flags.

### Consequences

- Core adaptive orchestration policy should use abstract fields such as `model_tier`, `reasoning_effort`, `delegation`, `context_policy`, `verification_policy`, and `escalation_policy`.
- Exact model names, CLI flags, or runtime-specific settings belong in optional provider mapping references or adapters.
- When a runtime cannot enforce a profile field, the skill should degrade to explicit guidance instead of treating that as a fatal error.

### Related Context

- topics/adaptive-orchestration.md
- topics/adaptive-orchestration/mvp.md

## DEC-004 - Keep Adaptive Orchestration Conservative

Status: active
Date: 2026-08-25

### Decision

Adaptive orchestration should remain a conservative execution-policy assessor. It may apply simple, auditable predicates from task descriptors and routed project context, but it should not try to outguess project-scoped rules, implementation owners, or nuanced local tradeoffs.

### Rationale

Project-specific context and implementer judgment will usually be better than a generic orchestration skill at interpreting local priorities, workflow norms, and edge-case tradeoffs. The skill is most useful when it selects a coarse execution profile, identifies obvious dependency or risk gates, and preserves explicit project rules rather than inventing deeper planning conclusions.

### Consequences

- Treat project-scoped rules, accepted plans, task dependencies, and implementation-owner judgment as authoritative inputs.
- Use adaptive orchestration for coarse classification, verification/escalation posture, context policy, and runtime capability guidance.
- Avoid deriving clever launch-readiness or priority conclusions beyond explicit dependencies, blockers, risk thresholds, and verification availability.
- When project context supports multiple reasonable interpretations, surface the ambiguity or ask for clarification instead of deciding through hidden heuristics.

### Related Context

- topics/adaptive-orchestration.md
- topics/adaptive-orchestration/mvp.md

## DEC-005 - Keep Cost Accounting Adapter-Owned

Status: active
Date: 2026-08-29

### Decision

Adaptive orchestration may expose optional runtime cost observations, but exact cost accounting is not part of the core `execution_profile` and must remain owned by runtime adapters, provider mappings, or outer launchers.

### Rationale

Provider pricing, billing units, metering availability, and account-specific behavior change outside the portable skill core. The core policy should select capability from task complexity, consequence, ambiguity, and verification risk, not from token budget or projected price alone.

### Consequences

- Shared policy files must not require cost fields, price tables, billing units, or provider-specific cost labels.
- Runtime adapters may report `cost_observation` only as an optional result field and must label projected values as estimates unless measured by a runtime-owned meter.
- High-cost side effects still use approval gates, but cost observations do not mutate or re-rank the original abstract profile.

### Related Context

- topics/adaptive-orchestration.md
- topics/adaptive-orchestration/roadmap.md
- plugins/adaptive-orchestration/skills/adaptive-orchestration/references/runtime-adapter-contract.md

## DEC-006 - Enforce Model And Reasoning At Launch Time

Status: active
Date: 2026-08-29

### Decision

Adaptive orchestration must support parent-launcher directives that map abstract `model_tier` and `reasoning_effort` into concrete task/session creation controls before a child agent starts.

### Rationale

An already-running child task usually cannot truthfully change the model or reasoning effort it was launched with. The useful enforcement point is the parent agent, CLI, UI task chip, scheduler, or wrapper that creates the next session.

### Consequences

- Launch-time enforcement is the next implementation direction after AO-013.
- Shared policy remains abstract; concrete Codex model names, Claude Code aliases, thinking values, effort flags, and task-chip controls belong in runtime-owned launch mappings.
- Child task prompts should still carry the abstract profile so the child can follow verification/escalation policy and report launch-control gaps.
- If the launcher cannot apply required controls, it should record the fallback and pause or block when the weaker launch would be inadequate for task risk.

### Related Context

- topics/adaptive-orchestration.md
- topics/adaptive-orchestration/roadmap.md
- plugins/adaptive-orchestration/skills/adaptive-orchestration/references/launch-contract.md
