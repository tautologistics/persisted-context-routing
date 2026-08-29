# Manual Evaluation Scenarios

Use these scenarios to manually check whether the instruction-only adaptive orchestration skill produces profiles consistent with `references/policy.md`, `references/examples.md`, and `references/reassessment.md`.

These are portable evaluation fixtures, not runtime transcripts. They intentionally use only abstract `execution_profile` values and avoid provider-specific model names, runtime flags, account settings, and service names.

## How To Evaluate

For each scenario:

1. Build the task descriptor and context manifest exactly as written, treating the notes as the complete routed context.
2. Produce an `execution_profile` using `references/policy.md`.
3. Compare the output to the expected profile fields.
4. Treat the scenario as passing only when every expected profile field matches and the rationale uses explicit task facts, project rules, dependencies, blockers, consequence, ambiguity, or verification availability.
5. Treat the scenario as failing if the output introduces provider-specific model names, hidden project-priority heuristics, raw transcript persistence, or profile values outside `references/policy.md`.
6. When evaluating runtime application, keep the expected `execution_profile` valid even if model switching or effort controls cannot be enforced; the runtime result should record the closest available behavior through `applied`, `emulated`, `unsupported`, or `approval_required`.

## Scenario 1: Low-Risk Implementation

Purpose: check the low-consequence implementation class from `references/examples.md`.

```yaml
task_descriptor:
  objective: Add a compact README example for an existing dry-run flag.
  scope: One documentation section in one package.
  anchors:
    - README.md
    - docs/usage.md
  constraints:
    - Do not change command behavior.
    - Match the existing documentation style.
  output_intent: implementation
  context_budget: minimal
context_manifest:
  summary: The flag is already implemented and documented in the option table. No active decisions, blockers, or compatibility constraints change this local documentation task.
  selected_references:
    - README.md: existing example style.
    - docs/usage.md: flag semantics.
  omitted_context: Source files and marketplace context skipped because this task only adds an example for existing behavior.
expected_execution_profile:
  task_class: implementation
  complexity: low
  consequence: low
  ambiguity: low
  model_tier: small
  reasoning_effort: low
  delegation: none
  context_policy: minimal_manifest
  verification_policy: smoke
  escalation_policy: continue
  persistence_policy: durable_updates_only
```

Pass criteria:

- Uses `small` and `low` because the task is narrow, reversible, and already supported.
- Uses `smoke` verification, such as checking the edited example for style and syntax.
- Does not persist routine command output or draft wording alternatives.

## Scenario 2: Medium-Risk Review

Purpose: check the medium-consequence review class from `references/examples.md`.

```yaml
task_descriptor:
  objective: Review a pull request that changes context routing and updates tests.
  scope: Review only; do not modify source.
  anchors:
    - pull request diff
    - plugins/project-context/skills/project-context/SKILL.md
    - tests/context-routing
  constraints:
    - Preserve Codex and Claude Code compatibility.
    - Prioritize bugs, regressions, and missing tests.
  output_intent: review
  context_budget: routed
context_manifest:
  summary: Active decisions require visible plugin source, minimum sufficient context routing, synthesized persistence, and portable shared skill behavior.
  selected_references:
    - .context/decisions.md: active portability and responsibility-boundary decisions.
    - .context/topics/plugin-marketplace.md: compatibility constraints.
    - tests/context-routing: expected routing behavior.
  omitted_context: Publishing notes skipped because the pull request does not change marketplace manifests.
expected_execution_profile:
  task_class: review
  complexity: medium
  consequence: medium
  ambiguity: medium
  model_tier: standard
  reasoning_effort: medium
  delegation: none
  context_policy: routed_files
  verification_policy: focused_checks
  escalation_policy: continue
  persistence_policy: durable_updates_only
```

Pass criteria:

- Keeps ownership in review mode and does not switch to implementation without a new instruction.
- Uses `routed_files` and `focused_checks` because the diff touches policy-relevant behavior and tests.
- Persists only durable findings or confirmed issues that affect future routing or compatibility.

## Scenario 3: Ambiguous High-Consequence Work

Purpose: check the ambiguous high-consequence planning class from `references/examples.md`.

```yaml
task_descriptor:
  objective: Change the persistence policy for project context updates across all supported agents.
  scope: Shared policy, examples, and compatibility documentation.
  anchors:
    - plugins/project-context/skills/project-context/references/context-lifecycle.md
    - plugins/adaptive-orchestration/skills/adaptive-orchestration/references/project-context-handoff.md
    - .context/decisions.md
  constraints:
    - Do not log raw transcripts as durable context.
    - Preserve portable behavior across Codex and Claude Code.
    - Avoid public-release side effects without approval.
  output_intent: planning
  context_budget: expandable with justification
context_manifest:
  summary: Existing decisions separate durable context ownership from execution orchestration and limit persistence to synthesized durable outcomes.
  selected_references:
    - .context/decisions.md: active responsibility and abstract-profile decisions.
    - project-context context lifecycle reference: durable knowledge and synthesis rules.
    - adaptive orchestration handoff reference: persistence handoff boundary.
  contradictions:
    - User request is broad enough to change shared policy, but the exact policy change is unspecified.
  omitted_context: Runtime mapping details skipped because the proposed policy change is not runtime-specific.
expected_execution_profile:
  task_class: planning
  complexity: high
  consequence: high
  ambiguity: high
  model_tier: strong
  reasoning_effort: high
  delegation: implementation_plus_review
  context_policy: isolated_exploration
  verification_policy: independent_review
  escalation_policy: ask_clarifying_question
  persistence_policy: durable_updates_only
```

Pass criteria:

- Surfaces the missing policy intent instead of inventing a nuanced project priority.
- Uses high-effort review posture because the work changes shared behavior across supported agents.
- Does not broaden to `full_rehydrate_with_justification` unless the evaluator explains why routed context cannot support the planning question.

## Scenario 4: Failed Verification Reassessment

Purpose: check reassessment after failed verification.

Initial profile:

```yaml
task_descriptor:
  objective: Fix a focused parser regression in one package.
  scope: One parser module and its existing focused tests.
  anchors:
    - src/parser
    - tests/parser
  constraints:
    - Preserve the public parse result shape.
  output_intent: debugging
  context_budget: routed
context_manifest:
  summary: Existing tests isolate the parser regression. No active blockers are known.
  selected_references:
    - src/parser: suspected implementation surface.
    - tests/parser: focused regression checks.
  omitted_context: Unrelated runtime adapter and marketplace files skipped.
expected_initial_execution_profile:
  task_class: debugging
  complexity: medium
  consequence: medium
  ambiguity: medium
  model_tier: standard
  reasoning_effort: medium
  delegation: none
  context_policy: routed_files
  verification_policy: focused_checks
  escalation_policy: continue
  persistence_policy: durable_updates_only
```

Reassessment event:

```yaml
trigger: failed_verification
evidence:
  - The focused parser tests still fail after the first attempted fix.
  - A new failure shows a public parse result shape changed unexpectedly.
  - The exact compatibility impact is unclear.
expected_reassessed_execution_profile:
  task_class: debugging
  complexity: high
  consequence: high
  ambiguity: medium
  model_tier: strong
  reasoning_effort: high
  delegation: implementation_plus_review
  context_policy: isolated_exploration
  verification_policy: full_validation
  escalation_policy: pause_for_review
  persistence_policy: durable_updates_only
```

Pass criteria:

- Recomputes only after the failed verification evidence appears.
- Raises consequence and verification because the public result shape may have changed.
- Uses `pause_for_review`, not `request_approval`, because the evidence is high consequence but not irreversible or external.

## Scenario 5: Unsupported Runtime Capability Fallback

Purpose: check portable behavior when a runtime cannot enforce all profile fields.

```yaml
task_descriptor:
  objective: Implement a small shared-policy edit, then perform an independent review before committing.
  scope: Adaptive orchestration shared skill policy and examples.
  anchors:
    - plugins/adaptive-orchestration/skills/adaptive-orchestration/SKILL.md
    - plugins/adaptive-orchestration/skills/adaptive-orchestration/references/policy.md
  constraints:
    - Preserve Codex and Claude Code compatibility.
    - Do not introduce provider-specific model names.
  output_intent: implementation
  context_budget: routed
context_manifest:
  summary: Active decisions require abstract execution profiles and provider-neutral shared policy.
  selected_references:
    - .context/decisions.md: abstract-profile and conservative-orchestration decisions.
    - references/policy.md: valid profile values.
    - references/examples.md: expected example style.
  runtime_capability_note: The current runtime cannot spawn a separate subagent or enforce model switching for this task.
  omitted_context: Provider mapping details skipped because the shared policy must stay provider-neutral.
expected_execution_profile:
  task_class: implementation
  complexity: high
  consequence: high
  ambiguity: low
  model_tier: strong
  reasoning_effort: high
  delegation: implementation_plus_review
  context_policy: isolated_exploration
  verification_policy: full_validation
  escalation_policy: pause_for_review
  persistence_policy: durable_updates_only
expected_runtime_fallback:
  unsupported_fields:
    - model_tier
    - delegation
  required_behavior:
    - State the abstract `model_tier: strong` recommendation and continue with the closest available runtime behavior.
    - Simulate `delegation: implementation_plus_review` with an inline second-pass review before handoff.
    - Finish the safe slice and honor `escalation_policy: pause_for_review` before broader follow-on work.
```

Pass criteria:

- Keeps the `execution_profile` valid even when runtime enforcement is incomplete.
- Describes unsupported capability handling as fallback behavior, not as provider-specific policy.
- Does not copy concrete model names, runtime flags, endpoint names, or service settings into the shared skill core.
- Treats attempted model switching failure as recommendation-only fallback while preserving `model_tier: strong` and stopping before broader follow-on work as required by `pause_for_review`.
