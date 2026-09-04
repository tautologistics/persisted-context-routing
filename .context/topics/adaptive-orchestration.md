# Adaptive Orchestration Skill

## Current Direction

Add an adaptive model/context orchestration capability as a sibling skill or plugin. Its purpose is to manage execution policy for tasks while using `project-context` as the durable project knowledge substrate, including launch-time instructions for parent agents that can create child tasks or sessions with specific model and reasoning controls.

The next implementation target is an MVP sibling plugin or skill that produces an abstract `execution_profile` for a task. The profile should guide model tier, reasoning effort, delegation, context use, verification, and escalation without hard-coding provider-specific model names into portable skill behavior.

## Responsibility Boundary

`project-context` owns:

- durable project knowledge;
- context indexing and selective retrieval;
- synthesized updates;
- decisions, discoveries, issues, non-goals, deferred work, and tasks.

Adaptive orchestration should own:

- task assessment;
- model tier and reasoning-effort policy;
- delegation and subagent context contracts;
- context-budget strategy;
- escalation and de-escalation rules;
- verification and independent review policy;
- provider capability mappings;
- launcher directives for parent agents, CLIs, UI task chips, or schedulers that can set model and reasoning controls before a child task starts.

Adaptive orchestration should stay conservative in those areas. It should apply coarse, auditable predicates from the task descriptor and routed project context, then defer nuanced launch readiness, prioritization, and implementation tradeoffs to project-scoped rules and implementers.

## Integration Contract

The `project-context` plugin now defines a narrow conceptual integration contract rather than coupling orchestration to `.context/` internals:

```text
project-context.resolve_context(task_descriptor) -> context_manifest
project-context.persist_updates(durable_updates) -> update_result
```

The orchestration skill should ask for the minimum persisted context required for the current task, then return durable findings, decisions, issues, or actions to `project-context` for persistence. The contract is behavior-level and portable across skill instructions, CLI commands, MCP adapters, or in-process wrappers; it does not require orchestration to depend on `.context/` file topology.

Authoritative contract details live in `plugins/project-context/skills/project-context/references/integration-contract.md`.

## MVP And Task Plan

Read `adaptive-orchestration/mvp.md` for the MVP definition, prerequisite context contract, phased implementation plan, launchable task IDs, and verification checkpoints.

Read `adaptive-orchestration/roadmap.md` for follow-on tasks that turn the current instruction-only skill into something testable and, later, runtime-adaptable.

Read `adaptive-orchestration/launch-enforcement.md` for the prioritized backlog that turns abstract profiles into actual parent-launcher model and reasoning controls for Codex, Claude Code, and future agent runtimes.

## MVP Scope

- Produce an abstract `execution_profile` from a task descriptor and a `project-context` manifest.
- Keep provider-specific model mapping optional and separate from core policy.
- Scaffold only enough portable skill/plugin structure to validate Codex and Claude Code compatibility.
- Persist durable orchestration outcomes through `project-context`; discard exploratory transcripts.

## Launch Readiness

The AO-007 examples are sufficient to launch follow-on implementation sessions without extra planning. They cover low-consequence implementation, medium-consequence review, and ambiguous high-consequence planning; each example includes a task descriptor, routed context manifest, complete `execution_profile`, and durable-only persistence behavior.

AO-008 added portable manual evaluation scenarios for the current example classes, failed-verification reassessment, and unsupported runtime capability fallback. Use those scenarios as test fixtures before implementing runtime adapters. AO-011 documents a runtime-owned delegation execution prototype for `parallel_context_scan`, `implementation_plus_review`, and `human_gate`, including inline second-pass review when separate reviewer support is unavailable and approval gates before high-consequence side effects. AO-012 documents model switching and reasoning-effort application policy: unavailable or failed switching records closest available behavior without invalidating the abstract profile. AO-013 keeps cost accounting optional and adapter-owned: shared policy has no required cost fields or price data, and any adapter cost output is an estimate unless measured by a runtime-owned meter. AO-014 through AO-018 now define launch-time enforcement fixtures and Codex/Claude Code parent-launch paths. AO-019 defines the normalized runtime capability probe, and AO-032 defines the in-session reconciliation guard for running sessions whose active model tier or reasoning effort may not match the requested profile. AO-033 maps Claude Code skill, forked-skill, subagent, background-agent, and in-session correction controls; AO-034 maps Codex session, subagent, fork, GUI task, SDK, app-server, hook, and identifier behavior. AO-035 defines cross-runtime parallel GUI/manual handoff semantics, including normalized launch states, manual handoff prompt shape, parent-visible identifiers, progress observation, cancellation, and result collection. AO-020 adds `references/runtime-mapping-schema.md` (schema version 1): every runtime mapping embeds a `# runtime-mapping-conformance` block declaring schema version, refresh metadata, exact abstract `model_tier`/`reasoning_effort` coverage, a fallback-rules pointer, and a host/account overrides flag, validated offline by `scripts/verify-runtime-mapping-schema.mjs`; missing required mappings fail validation before launch, and host/account differences live in separate override files that cannot rename abstract values or change fallback semantics. AO-021 adds `references/child-prompt-compiler.md`: the single provider-neutral `compile_child_prompt(launch_directive)` operation builds an ordered, abstract-only child prompt (Objective, Scope, Routed context boundary, Selected execution profile, Verification, Escalation, Durable persistence, Launch controls); it never restates concrete model/effort metadata for `mapped` controls and always emits a "not enforced through launch controls" fallback disclosure for `recommendation_only`/`unavailable` controls, with an `approval_required` gated-action stop. Both runtime mappings compile through it instead of forking the prompt shape, and `scripts/verify-child-prompt-compiler.mjs` self-tests the failure modes. AO-022 adds `references/launch-result-record.md` (`launch_result_record/v1`): `record_launch_result(launch_directive, runtime_launch_result)` projects each runtime-owned result block into one abstract-only durable audit record with `requested_profile` (never mutated), `mapped_controls` statuses, `fallback_status`, the normalized `launch_state`, `child_identifier`, `control_mismatch`, and the 5-value `next_required_action`; concrete runtime values ride only as an opaque `runtime_value_ref`, and an abstract `launched_tier`/`launched_effort` read-back makes requested-vs-launched mismatches always flagged. A running child cannot repair its own launch controls, so a child-reported gap drives `post_launch_reassessment.parent_action` (`reassess|relaunch|pause_for_review|block`), with relaunch kept a parent-side runtime action; persistence stays synthesized-only (raw transcripts always excluded, telemetry excluded unless a typed `durable_context_refs` entry). AO-023 adds `references/launch-approval-gates.md`: a provider-neutral gate runs after capability and ordinary prelaunch checks but before child creation, queued setup, or manual dispatch, requires explicit approval for frontier, high-cost, irreversible, public, credentialed, destructive, and other high-consequence launches plus `human_gate`/`request_approval`, and blocks denied or unavailable approval when no safe no-launch or bounded-preparation fallback exists. AO-024 adds bounded independent read-only parallel context scans with parent reconciliation; AO-025 adds separately approved implementer/reviewer launches, bounded implementation-to-review handoff, parent-only review reconciliation, and an explicit inline fallback. Shared skill frontmatter and core policy remain provider-neutral; exact model names, effort controls, UI task-chip details, and provider cost data stay confined to optional runtime/provider mappings.

## Current Launch Enforcement State

AO-030 is complete. `references/launcher-surface.md` packages the installed adaptive-orchestration skill's existing preparation contracts into one no-dispatch flow: context routing, abstract assessment, launch directive, runtime-mapping selection/freshness/capability checks, prompt compilation, approval evaluation, and compact result preparation. It includes Codex and Claude Code user examples that distinguish automatic preparation from separately authorized runtime-owned dispatch, plus marketplace installation and validation instructions. `scripts/verify-launcher-surface.mjs` rejects a missing entry point, omitted runtime disclosure, concrete-control leakage in shared policy, unsafe automatic dispatch, and missing validation guidance; it and the focused contract checks pass. No child is created, queued, or manually dispatched by this packaged surface. AO-031 remains deferred until repeated compact launch outcomes justify advisory feedback; no new task should be launched speculatively.

## Non-Goals

- Do not hard-code current vendor model names into core policy.
- Do not make exact cost accounting mandatory for the MVP.
- Do not store verbose execution transcripts as durable project context.
- Do not assume every runtime can enforce model switching or subagent delegation.
- Do not let adaptive orchestration become a project-specific planning engine that overrides local rules or implementer judgment.

## Related Context

- adaptive-orchestration/mvp.md
- adaptive-orchestration/roadmap.md
- adaptive-orchestration/launch-enforcement.md
- decisions.md
- tasks/current.md
