# Adaptive Orchestration MVP

Use this file to launch small implementation sessions for the sibling adaptive orchestration capability.

## Objective

Create a portable sibling skill or plugin that turns a task descriptor plus minimal persisted project context into an abstract `execution_profile`. The profile should guide how an agent approaches the task: model tier, reasoning effort, delegation, context policy, verification, and escalation.

The MVP does not need to enforce model switching in every runtime. It should define stable policy and instructions that runtimes can apply when they have the capability.

## Prerequisite Context Contract

Adaptive orchestration depends on `project-context` for durable knowledge routing and persistence.

Required conceptual operations:

```text
project-context.resolve_context(task_descriptor) -> context_manifest
project-context.persist_updates(durable_updates) -> update_result
```

Minimum `task_descriptor` fields for orchestration:

- objective: what the user wants done;
- scope: known repository, package, file, feature, or subsystem boundaries;
- anchors: paths, symbols, issue IDs, plans, or artifacts mentioned by the user;
- constraints: explicit user instructions, compatibility requirements, non-goals, deadlines, or risk limits;
- output_intent: implementation, review, planning, explanation, validation, handoff, or research;
- context_budget: optional cap or preference for how much persisted context to load.

Minimum `context_manifest` fields consumed by orchestration:

- summary of task-relevant durable facts;
- selected context references with routing rationale;
- active decisions, non-goals, blockers, issues, and open questions that affect execution;
- current tasks or next actions that constrain the work;
- omitted context areas when nearby context was deliberately skipped;
- contradictions or missing context that should trigger escalation.

Minimum `durable_updates` returned after execution:

- decisions, findings, issues, actions, non-goals, current-state changes, or open questions that should change future reasoning;
- evidence or rationale for each update;
- destination hints when the caller knows the relevant context area.

This prerequisite is currently satisfied by `plugins/project-context/skills/project-context/references/integration-contract.md`; future adaptive orchestration tasks should consume that contract rather than restating `.context/` file internals.

## MVP Output Contract

Conceptual operation:

```text
adaptive-orchestration.assess(task_descriptor, context_manifest) -> execution_profile
```

`execution_profile` should include:

- task_class: implementation, debugging, review, planning, docs, research, validation, or handoff;
- complexity: low, medium, high, or unknown;
- consequence: low, medium, high, or irreversible;
- ambiguity: low, medium, high, or blocked;
- model_tier: small, standard, strong, or frontier;
- reasoning_effort: low, medium, or high;
- delegation: none, parallel_context_scan, implementation_plus_review, or human_gate;
- context_policy: minimal_manifest, routed_files, isolated_exploration, or full_rehydrate_with_justification;
- verification_policy: none, smoke, focused_checks, full_validation, or independent_review;
- escalation_policy: continue, ask_clarifying_question, request_approval, pause_for_review, or block;
- persistence_policy: durable_updates_only, with a reminder to discard exploratory transcripts.

Use abstract tiers in the skill core. Provider-specific mappings, such as exact model names or runtime flags, belong in a separate reference or adapter.

## MVP Behavior

1. Build a task descriptor from the user's request and known project anchors.
2. Ask `project-context` for a minimal context manifest.
3. Score the task along lightweight dimensions: complexity, consequence, ambiguity, scope, context volume, reversibility, and verification availability.
4. Return an `execution_profile` with concise rationale.
5. Reassess after major new evidence, failed verification, changed scope, or user correction.
6. Return durable outcomes to `project-context` only when they pass the durable knowledge test.

## Non-Goals

- Do not implement cost accounting as a required MVP feature.
- Do not store raw transcripts, exploratory notes, or per-turn routing logs as durable context.
- Do not make `project-context` responsible for model selection or reasoning effort.
- Do not assume every runtime can spawn subagents or change models mid-task.
- Do not hard-code vendor model names into shared `SKILL.md` instructions.

## Implementation Phases

### Phase 1: Portable Skill Skeleton

Create visible plugin source for adaptive orchestration with shared frontmatter limited to portable fields. Keep the skill body focused on assessing tasks and returning an execution profile.

### Phase 2: Policy References

Define the scoring dimensions, profile schema, default policy table, reassessment triggers, and persistence handoff rules in references that the skill can route to selectively.

### Phase 3: Marketplace Integration

Add Codex and Claude Code plugin manifests and marketplace entries after the source layout exists. Validate manifests and shared skill metadata.

### Phase 4: Examples And Hardening

Add a few examples that show low, medium, and high consequence tasks producing different profiles. Keep examples short enough to be useful as policy tests.

## Verification Checkpoints

- After Phase 1: source exists under `plugins/adaptive-orchestration/` and the shared `SKILL.md` uses portable frontmatter only.
- After Phase 2: the skill can route from a task descriptor and context manifest to an `execution_profile` without provider names.
- After Phase 3: marketplace manifests reference the new plugin and available validators pass.
- After Phase 4: examples cover at least implementation, review, and ambiguous/high-consequence tasks.

## Risks And Mitigations

- Risk: the skill becomes vague advice instead of operational policy. Mitigation: require a concrete `execution_profile` shape and examples.
- Risk: provider-specific model names leak into portable core instructions. Mitigation: keep provider mapping in an optional adapter reference.
- Risk: orchestration bypasses project context routing and reads everything. Mitigation: require `resolve_context` before profile generation when `.context/INDEX.md` exists.
- Risk: agents persist too much process detail. Mitigation: make `durable_updates_only` the default persistence policy.
