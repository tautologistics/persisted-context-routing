# Execution Profile Policy

Use this reference when assessing a task, choosing `model_tier` or `reasoning_effort`, or producing an `execution_profile`.

The policy is abstract and runtime portable. Shared skill instructions and this core policy must use only these model tiers: `small`, `standard`, `strong`, and `frontier`. Exact provider model names, runtime flags, and service-specific mappings belong in optional provider adapters.

Keep assessment conservative. Use explicit task facts, project-scoped rules, dependencies, blockers, consequence, ambiguity, and verification availability as the basis for profile fields. Do not infer nuanced project priorities or implementation tradeoffs through hidden heuristics; when local context allows multiple reasonable choices, surface the ambiguity or defer to project rules and implementers.

## Profile Schema

Return a concise `execution_profile` with these fields:

```yaml
task_class: implementation | debugging | review | planning | docs | research | validation | handoff
complexity: low | medium | high | unknown
consequence: low | medium | high | irreversible
ambiguity: low | medium | high | blocked
model_tier: small | standard | strong | frontier
reasoning_effort: low | medium | high
delegation: none | parallel_context_scan | implementation_plus_review | human_gate
context_policy: minimal_manifest | routed_files | isolated_exploration | full_rehydrate_with_justification
verification_policy: none | smoke | focused_checks | full_validation | independent_review
escalation_policy: continue | ask_clarifying_question | request_approval | pause_for_review | block
persistence_policy: durable_updates_only
```

Do not add cost, pricing, or usage-accounting fields to the core `execution_profile`. Cost accounting, when useful, is an optional runtime-adapter observation recorded after a profile exists.

Include a short rationale when the selected profile is not the default for the task class or when any dimension is `high`, `irreversible`, `unknown`, or `blocked`.

## Assessment Dimensions

### task_class

Classify by the user's intended output:

- `implementation`: create or modify behavior, files, configuration, or tests.
- `debugging`: investigate a failure, root cause, or unexpected behavior.
- `review`: assess code, plans, diffs, artifacts, or risks without owning the primary change.
- `planning`: break down scope, define tasks, or choose an approach before implementation.
- `docs`: write or revise documentation, policy, examples, or durable context.
- `research`: gather external or source-grounded information before deciding.
- `validation`: run checks, inspect results, or confirm a stated behavior.
- `handoff`: summarize state, prepare continuation, or transfer ownership.

### complexity

Estimate implementation and reasoning shape:

- `low`: one narrow surface, local consequences, familiar pattern, clear verification.
- `medium`: multiple related files, modest design choices, or some integration risk.
- `high`: cross-module behavior, public contracts, migrations, concurrency, security, or broad blast radius.
- `unknown`: insufficient context to estimate complexity.

### consequence

Estimate downside if the answer or change is wrong:

- `low`: easy to revert, limited to local docs, examples, tests, or non-production code.
- `medium`: user-facing behavior, workflow friction, or moderate maintenance cost.
- `high`: production reliability, data integrity, security, privacy, money, legal, health, or reputation risk.
- `irreversible`: destructive operations, unrecoverable data loss, public release, credential exposure, or external side effects that cannot be easily undone.

### ambiguity

Estimate clarity of the request and available context:

- `low`: objective, scope, constraints, and verification are clear.
- `medium`: some assumptions are needed, but conservative defaults are safe.
- `high`: likely divergent interpretations or missing context could materially change the work.
- `blocked`: proceeding would be unsafe or impossible without user input, approval, credentials, or external state.

## Default Selection Policy

Start from the task class, then raise or lower individual fields based on complexity, consequence, ambiguity, and verification availability.

| Condition | model_tier | reasoning_effort | delegation | context_policy | verification_policy | escalation_policy |
| --- | --- | --- | --- | --- | --- | --- |
| Low-complexity docs, handoff, or validation with low consequence and low ambiguity | `small` | `low` | `none` | `minimal_manifest` | `smoke` | `continue` |
| Routine implementation, debugging, review, planning, docs, or research | `standard` | `medium` | `none` | `routed_files` | `focused_checks` | `continue` |
| High complexity, high consequence, public contract changes, security/privacy/data-risk work, or unclear verification | `strong` | `high` | `implementation_plus_review` | `isolated_exploration` | `full_validation` | `pause_for_review` |
| Irreversible consequence, high ambiguity with high consequence, safety-critical work, or repeated failed verification after reassessment | `frontier` | `high` | `human_gate` | `full_rehydrate_with_justification` | `independent_review` | `request_approval` |
| Context gaps or contradictions make the task impossible to execute safely | `strong` | `high` | `human_gate` | `routed_files` | `independent_review` | `ask_clarifying_question` or `block` |

Use the lowest tier and effort that can responsibly handle the assessed risk. Do not raise or lower `model_tier` for token budget, estimated cost, or provider pricing alone; select it when reasoning difficulty, consequence, ambiguity, or verification risk justifies the capability level.

## Field Rules

Apply field rules as coarse execution guidance. They are not a replacement for project-specific policies, accepted implementation plans, or owner judgment.

### model_tier

- `small`: narrow, low-risk classification, formatting, summaries, or mechanical validation.
- `standard`: default for ordinary implementation, debugging, reviews, planning, docs, research, and validation.
- `strong`: use for broad changes, difficult reasoning, high consequence, fragile context, or work that benefits from a second pass.
- `frontier`: reserve for highest-consequence, ambiguous, adversarial, safety-critical, or repeatedly failing work.

### reasoning_effort

- `low`: direct execution from clear instructions and known patterns.
- `medium`: compare alternatives, inspect context, and verify a focused result.
- `high`: reason through tradeoffs, failure modes, hidden dependencies, or high-stakes consequences.

### delegation

- `none`: one agent can safely complete the task.
- `parallel_context_scan`: independent reads or searches can reduce latency without splitting ownership.
- `implementation_plus_review`: one path implements while another reviews, or the same runtime simulates independent review before handoff.
- `human_gate`: user approval or review is required before continuing, committing, releasing, or taking an external side effect.

### context_policy

- `minimal_manifest`: use only the resolved context summary and explicit user anchors.
- `routed_files`: read the smallest set of routed files that can materially affect the task.
- `isolated_exploration`: investigate uncertain areas separately before changing shared state.
- `full_rehydrate_with_justification`: load broad context only when narrower routing cannot support a high-consequence or high-ambiguity task; state why the broader load is necessary.

### verification_policy

- `none`: only for pure explanation or explicitly unverifiable tasks.
- `smoke`: basic reference, syntax, or plausibility checks.
- `focused_checks`: targeted tests, linters, schema checks, link checks, or diff inspection tied to the change.
- `full_validation`: the repository or subsystem's expected validation suite for the changed surface.
- `independent_review`: separate review pass for high-risk or irreversible outcomes.

### escalation_policy

- `continue`: proceed with stated assumptions.
- `ask_clarifying_question`: stop for missing information when assumptions would materially change the result.
- `request_approval`: ask before irreversible, destructive, credentialed, external, or high-cost actions.
- `pause_for_review`: finish a safe slice and hold for user or reviewer inspection.
- `block`: stop because required information, permissions, credentials, or external state are unavailable.

### persistence_policy

`durable_updates_only` is the only core value. Persist synthesized decisions, findings, issues, actions, non-goals, current-state changes, and open questions when they would improve future work. Discard exploratory transcripts, routine command logs, and per-turn process notes.

## Reassessment

Recompute the profile when verification fails, scope changes, new high-consequence evidence appears, context contradicts the current plan, or the user corrects direction. If reassessment raises consequence to `irreversible` or ambiguity to `blocked`, escalate before continuing.

Read `references/reassessment.md` for trigger definitions, escalation outcome guidance, and the boundary between orchestration recommendations and runtime enforcement.
