---
name: adaptive-orchestration
description: Assess tasks and choose adaptive execution policy while delegating durable project context to project-context.
---

# Adaptive Orchestration

Use this skill when a task needs explicit execution policy for model tier, reasoning effort, delegation, context use, verification, escalation, launch-time task settings, or durable persistence.

Adaptive orchestration owns execution policy. It assesses the task, selects abstract execution guidance, and decides when to reassess, escalate, delegate, or verify. It must not hard-code provider-specific model names in shared policy or shared skill frontmatter.

`project-context` owns durable project context. When persisted project knowledge is relevant, call `project-context` to resolve the minimum durable context before assessment and to persist durable outcomes after execution. Adaptive orchestration should not take ownership of `.context/` topology or durable context storage.

## Responsibility Boundary

Adaptive orchestration owns:

- task assessment and execution profile guidance;
- abstract model tier and reasoning-effort policy;
- delegation, context-budget, escalation, and verification policy;
- launch-time directives for parent runtimes that can create new tasks or sessions;
- reassessment triggers and persistence policy.

`project-context` owns:

- durable project knowledge routing;
- selective persisted context retrieval;
- synthesized durable updates;
- decisions, findings, issues, non-goals, actions, and open questions.

## Default Flow

1. Build a concise task descriptor from the user request, scope, anchors, constraints, and intended output.
2. Before assessment, resolve minimal durable context through the `project-context` handoff:
   - call `project-context.resolve_context(task_descriptor)` when persisted project knowledge may affect execution;
   - use the returned `context_manifest` summary, selected references, constraints, decisions, issues, non-goals, tasks, omitted areas, contradictions, and open questions as the context boundary for assessment;
   - treat any file paths or headings in the manifest as routing references, not as a dependency on `.context/` topology.
3. Read `references/policy.md` when task assessment, model tier selection, reasoning effort selection, or an `execution_profile` is needed.
4. Read `references/reassessment.md` when new evidence may change the profile or when escalation may require human input, approval, review, or blocking.
5. Read `references/project-context-handoff.md` when resolving or persisting durable project context through `project-context`.
6. Read `references/examples.md` when examples would clarify profile selection or persistence behavior.
7. Read `references/evaluation.md` when manually testing whether profile selection matches policy and examples.
8. Read `references/runtime-adapter-contract.md` when adapting an abstract `execution_profile` into runtime-applied behavior.
9. Read `references/provider-mapping.md` only when adding or using provider-specific or runtime-specific values for an adapter.
10. Read `references/runtime-capability-probe.md` before mapping or claiming launch-time, current-session, in-session, subagent, GUI/manual-handoff, or child-identifier controls.
11. Read `references/control-reconciliation.md` at the start of a running session when requested model tier or reasoning effort may not match active controls, especially before substantive work that may require stronger controls.
12. Read `references/launch-contract.md` when a parent agent, CLI, UI task chip, or launcher can create a new task/session and may set model, reasoning effort, delegation, context, or approval controls before launch.
13. Read `references/launch-approval-gates.md` before creating a high-cost, frontier, irreversible, public, credentialed, destructive, or otherwise high-consequence child task.
14. Read `references/launch-directive-fixtures.md` when implementing or validating parent-launcher directives; pair its abstract fixtures with the selected runtime-owned mapping.
15. Read `references/parallel-gui-manual-handoff.md` when coordinating parallel GUI-visible work, manual task handoffs, subagent children, forked or background children, child identifiers, progress observation, cancellation, or result collection.
16. Read `references/parallel-context-scan-launch.md` when mapping `delegation: parallel_context_scan` into child work. Keep each child independent and read-only, then reconcile outputs before any write or conclusion.
17. Read `references/implementation-plus-review-launch.md` when mapping `delegation: implementation_plus_review` into child work. Reconcile implementation into bounded review input before a separate reviewer begins; otherwise use the explicit inline second-pass fallback and pause when independence is material.
18. Read `references/human-gate-launch.md` when mapping `delegation: human_gate`. Prepare the exact gated action, side-effect category, approval scope, and safe fallback, then pause before child creation or the action until the existing approval gate grants it.
19. Read `references/codex-launch-verification.md` when validating the Codex parent-side launch mapping; run its focused no-dispatch smoke check before any authorized live observation.
20. Read `references/claude-code-launch-verification.md` when validating Claude Code parent-side launch mappings; run its focused no-dispatch smoke checks before any authorized local observation.
21. Read `references/cross-agent-mapping-registry.md` when selecting a runtime-owned launch mapping for a parent-created child. Resolve an unknown environment to recommendation-only, no-dispatch fallback rather than inferred enforcement.
22. Read `references/launcher-surface.md` when a user needs the installed plugin's launch-preparation flow, runtime-specific usage guidance, or marketplace validation. It composes existing contracts and never authorizes or performs child dispatch.
23. Assess the task and return execution policy using abstract tiers and runtime-portable guidance.
24. Reassess when verification fails, scope changes, high-consequence evidence appears, context contradicts the current plan, or the user corrects direction.
25. Return only durable outcomes to `project-context`; discard exploratory transcripts and routine process notes.

## Policy References

- `references/policy.md`: task assessment dimensions, abstract `execution_profile` schema, default model tier and reasoning effort policy, delegation, context, verification, escalation, and persistence policy.
- `references/reassessment.md`: reassessment triggers, escalation outcomes, trigger-to-outcome guidance, and the boundary between orchestration policy recommendations and runtime enforcement.
- `references/project-context-handoff.md`: behavioral handoff with `project-context` for resolving minimal durable context and persisting durable updates without depending on `.context/` file topology.
- `references/examples.md`: compact assessment examples for implementation, code review, and ambiguous high-consequence work.
- `references/evaluation.md`: manual evaluation scenarios and pass/fail criteria for checking profile selection, reassessment, and unsupported runtime fallbacks.
- `references/runtime-adapter-contract.md`: portable adapter input and output contract for applying, emulating, approval-gating, or declining abstract profile fields.
- `references/provider-mapping.md`: optional adapter guidance for mapping abstract tiers and profile fields to provider-specific values or unsupported-capability fallbacks outside the shared skill core.
- `references/runtime-capability-probe.md`: provider-neutral pre-mapping capability result for launch, current-session observation, in-session control, subagent, GUI/manual handoff, freshness, and child identifiers.
- `references/control-reconciliation.md`: provider-neutral startup guard for reconciling requested model tier and reasoning effort with observed active controls, switch attempts, confirmation, verification, fallback, and next action.
- `references/launch-contract.md`: parent-launcher contract for turning an abstract profile into task/session creation settings before a child agent starts.
- `references/launch-approval-gates.md`: provider-neutral pre-creation approval decision for high-consequence child launches and their safe fallback boundary.
- `references/launch-directive-fixtures.md`: abstract launch-directive fixtures and child-prompt checks; combine these with a runtime-owned mapping before dispatch.
- `references/parallel-gui-manual-handoff.md`: portable semantics for parallel GUI-visible children, manual dispatch prompts, normalized launch states, progress observation, cancellation, and result collection.
- `references/parallel-context-scan-launch.md`: bounded read-only child-scan strategy, per-child approval boundary, parent reconciliation gate, and latency-only sequential fallback.
- `references/implementation-plus-review-launch.md`: separately launched implementer/reviewer strategy, bounded parent handoff, review-result reconciliation gate, and explicit inline second-pass fallback.
- `references/human-gate-launch.md`: bounded action-preparation and pause strategy for `human_gate`, reusing the pre-creation approval gate and retaining only synthesized approved decisions or blockers.
- `references/codex-launch-verification.md`: focused source smoke check and authorization-gated live-observation record for the Codex parent-side mapping.
- `references/claude-code-launch-verification.md`: focused source smoke checks and authorization-gated local-observation record for Claude Code parent-side launch mappings.
- `references/cross-agent-mapping-registry.md`: provider-neutral resolver for selecting a conforming runtime-owned mapping, with recommendation-only no-dispatch fallback for unknown environments.
- `references/launcher-surface.md`: installed-plugin launch-preparation flow, Codex and Claude Code user guidance, explicit dispatch boundary, and marketplace validation steps.
