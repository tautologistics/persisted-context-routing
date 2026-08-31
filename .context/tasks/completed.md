# Completed And Terminal Tasks

Use this file for completed, cancelled, rejected, superseded, and accepted-as-is context-level tasks that still matter for future reasoning.

Remove entries that no longer affect future decisions. If this file grows large, compact it or split it by domain or time period.

## Completed

- Created and published the initial `project-context` marketplace layout.
- Initialized `.context/` and project bootstrap files for future adaptive orchestration work.
- Defined the `project-context` integration contract for adaptive orchestration as behavior-level `resolve_context` and `persist_updates` operations.
- Completed AO-001 by adding visible `plugins/adaptive-orchestration/` source with Codex and Claude plugin metadata plus portable shared skill frontmatter. Marketplace entries remain intentionally deferred to AO-006.
- Completed AO-002 by adding `references/policy.md` for task assessment dimensions, abstract `execution_profile` schema, model tier and reasoning effort policy, and runtime-portable delegation, context, verification, escalation, and persistence choices.
- Completed AO-003 by adding a `project-context` handoff reference and wiring the adaptive orchestration skill to resolve minimal context before assessment, avoid depending on `.context/` topology, and persist only durable findings, decisions, issues, actions, non-goals, current-state changes, and open questions.
- Completed AO-004 by adding `references/reassessment.md` for failed verification, changed scope, new high-consequence evidence, context contradiction, and user correction triggers; escalation outcomes now cover clarifying questions, approval requests, review pauses, and blocking while preserving runtime-specific enforcement boundaries.
- Completed AO-005 by adding an optional `references/provider-mapping.md` adapter placeholder for runtime-specific model names, flags, settings, and unsupported-capability fallbacks while keeping shared skill policy abstract.
- Completed AO-006 by adding adaptive orchestration entries to both Codex and Claude Code marketplace manifests pointing at `./plugins/adaptive-orchestration`.
- Completed AO-007 by adding `references/examples.md` with compact implementation, review, and ambiguous high-consequence assessment examples. The examples use the AO-002 schema fields, abstract model tiers, and `durable_updates_only` persistence behavior without raw transcript logging.
- Reviewed AO-007 examples as sufficient for launching follow-on implementation sessions without extra planning. No example edits were needed; the examples satisfy the MVP's implementation, review, and ambiguous/high-consequence coverage checkpoint while preserving provider-neutral shared policy.
- Completed AO-008 by adding `references/evaluation.md` with portable manual scenarios for low-risk implementation, medium-risk review, ambiguous high-consequence planning, failed-verification reassessment, and unsupported runtime capability fallback. The expected profiles use only abstract `execution_profile` values.
- Completed AO-009 by adding `references/runtime-adapter-contract.md` with a provider-neutral adapter input and result shape that distinguishes applied, emulated, unsupported, and approval-required profile fields. Unsupported capabilities degrade to explicit guidance, inline review, user approval, pause, or block according to reassessment policy.
- Completed AO-010 by adding the first runtime-owned mapping example under `references/runtime-mappings/`. The mapping translates abstract profile fields into one concrete runtime's applied, emulated, unsupported, and approval-required behavior for model tier, reasoning effort, delegation, approval, verification, context, escalation, and persistence, with AO-008 fixture fallback expectations.
- Completed AO-011 by extending the runtime-owned managed-task mapping with a delegation execution prototype for `parallel_context_scan`, `implementation_plus_review`, and `human_gate`. The prototype classifies direct support, emulation, unsupported behavior, and approval requirements; it requires approval before irreversible, destructive, credentialed, external, high-cost, public, or otherwise high-consequence side effects and documents inline second-pass review when separate reviewer support is unavailable.
- Completed AO-012 by adding model switching and reasoning-effort application policy. The adapter contract now distinguishes direct enforcement, emulation, recommendation-only fallback, approval gates, and closest available behavior; the runtime-owned Codex managed task mapping records model tier as recommendation-only and reasoning effort as method-level emulation while preserving the AO-008 unsupported-runtime fixture.
- Completed AO-013 by keeping cost accounting optional and adapter-owned. The runtime adapter contract now allows an optional `cost_observation` that must be labeled as an estimate unless measured by a runtime-owned meter; shared core policy keeps cost out of required `execution_profile` fields and does not select model tiers solely by token budget or provider pricing.
- Reframed the post-AO-013 direction: adaptive orchestration must move next to launch-time enforcement, where parent agents or task launchers set model and reasoning controls before child task/session creation instead of merely documenting an assessment.
- Completed AO-015 by adding the Codex-owned parent task-launch adapter to `runtime-mappings/codex-task-launch.md`. It validates abstract launch directives, sends mapped model and thinking controls in the pre-dispatch task-creation request, keeps child prompts provider-neutral, and records fallback or rejection status without claiming children can change their own launch controls.
- Completed AO-016 by adding `scripts/verify-codex-launch-adapter.mjs` and a focused Codex launch-verification reference. The repeatable no-dispatch smoke check covers mapped launch metadata, abstract child prompts, launch-result identifiers, unavailable/rejected fallbacks, and shared-core boundary leakage; an optional low-risk live-dispatch observation remains authorization-gated.
- Completed AO-017 by adding the Claude Code-owned parent CLI launch adapter to `runtime-mappings/claude-code-task-launch.md`, refreshed against current Claude Code documentation. It sends mapped `--model` and `--effort` controls in one pre-launch command, preserves abstract child prompts, records truthful fallback or rejection status, and is covered by `scripts/verify-claude-code-launch-adapter.mjs` plus an authorization-gated local observation reference.
- Completed AO-018 by defining the Claude Code-owned agent-view and desktop task-chip control path in `runtime-mappings/claude-code-task-launch.md`. The documented agent-view path sets mapped model and effort defaults before dispatch; desktop task chips are treated as session-creation UI only unless a target runtime directly observes per-chip model or effort controls. `scripts/verify-claude-code-task-chip-path.mjs` covers the no-dispatch source check.
- Completed AO-032 by adding `references/control-reconciliation.md` and `scripts/verify-control-reconciliation.mjs`. The shared contract reconciles requested abstract model tier and reasoning effort with observed active controls, freshness, switch attempts, confirmation, effect timing, verification, fallback adequacy, and next action without runtime-specific values.
- Completed AO-033 by extending the Claude Code-owned mapping for skill `model` and `effort`, forked-skill `context: fork` routing, `agent` and `background` behavior, subagent frontmatter controls, Agent/Task model-only invocation, background-agent identifiers, status-line and telemetry observation, hook and Bash environment boundaries, `/model` and `/effort` correction timing, rejected-switch behavior, and conservative task-chip fallback. `scripts/verify-claude-code-skill-subagent-controls.mjs` covers the no-dispatch source check.
- Completed AO-034 by extending the Codex-owned mappings for current-session `/model`, `/reasoning`, and `/status` behavior; hook model visibility and reasoning-effort absence; app-server `thread.sessionId` and fork correlation; SDK and GUI task creation controls; subagent inheritance and explicit child model/effort configuration; forked-task and queued-client identifier states; and AO-032 pause/relaunch fallback when active controls cannot be verified. `scripts/verify-codex-session-subagent-controls.mjs` covers the no-dispatch source check.
- Completed AO-035 by adding `references/parallel-gui-manual-handoff.md`, linking it from the skill flow and shared launch/probe/adapter/provider references, and projecting Codex plus Claude Code child surfaces into normalized parallel/manual semantics. Launch results now distinguish `created`, `queued`, `manually_required`, `started_with_unknown_controls`, `not_launched`, and `rejected`; the manual handoff prompt shape requires pre-dispatch model/effort controls when available, child identifiers, progress observation, cancellation, and result collection to be reported separately. `scripts/verify-parallel-gui-manual-handoff.mjs` covers the no-dispatch source check.

## Cancelled

- None currently.

## Rejected

- None currently.

## Superseded

- None currently.

## Accepted As-Is

- None currently.
