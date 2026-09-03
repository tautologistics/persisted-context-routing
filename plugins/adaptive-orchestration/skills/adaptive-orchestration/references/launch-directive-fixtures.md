# Launch Directive Fixtures

Use these executable fixtures to implement or validate a parent launcher before it creates a child task or session. They instantiate the provider-neutral `launch_directive` shape from `launch-contract.md`; concrete model names, effort values, flags, and task-chip controls are supplied only by the selected runtime-owned mapping.

## Fixture Execution Rules

For every fixture:

1. Produce the listed abstract `execution_profile` before reading a runtime mapping.
2. Select the Codex or Claude Code runtime mapping, resolve each `launch_controls` entry, and apply mapped controls before task or session creation.
3. Compile the child prompt from the listed requirements. Do not duplicate concrete launch metadata in the prompt.
4. Run every required prelaunch check. Do not dispatch when `effective_launch.may_launch` is `false`.
5. Evaluate `approval_gate` through `launch-approval-gates.md`. Do not dispatch unless it permits child creation.
6. Return a compact launch result containing the requested profile, each control status, approval-gate decision, fallback used, and child task/session identifier or blocked action.

Control statuses have these meanings:

- `mapped`: apply the runtime-owned value before dispatch.
- `recommendation_only`: put the abstract recommendation in the child prompt and record that no launch control was applied.
- `approval_required`: obtain the stated approval before dispatch; do not treat prompt guidance as approval.
- `unavailable`: no usable control or safe fallback exists; do not dispatch unless the fixture explicitly permits a lower-risk fallback.

## Portable Child Prompt Shape

Every fixture's `child_task_prompt` must contain these sections, using only abstract values:

```text
Objective: <user-visible outcome>
Scope: <included surface and explicit non-goals>
Routed context boundary: <selected references and deliberately omitted areas>
Selected execution profile: <full abstract execution_profile>
Verification: <specific required checks>
Escalation: <approval, review, and stop boundaries; report launch-control gaps>
Durable persistence: return only synthesized decisions, findings, issues, actions, current-state changes, or questions; do not persist raw transcripts.
```

## Fixture 1: Small Codex Task Creation

```yaml
fixture_id: codex-small-task-creation
runtime_target: codex_task_creation
execution_profile:
  task_class: docs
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
launch_controls:
  model_tier: {requested: small, status: mapped}
  reasoning_effort: {requested: low, status: mapped}
  delegation: {requested: none, status: mapped}
child_task_prompt:
  objective: Add one existing-behavior documentation example.
  scope: One documented section; do not change behavior.
  routed_context_boundary: README style and the flag semantics only; source and unrelated runtime mappings omitted.
  verification: Check the rendered syntax, existing style, and final diff.
  escalation: Report a missing launch control; stop if scope expands beyond documentation.
  durable_persistence: Persist only a material documentation-state update.
prelaunch_checks:
  - {check: mapping_covers_requested_model_tier, required: true, status: pending}
  - {check: mapping_covers_requested_reasoning_effort, required: true, status: pending}
  - {check: child_prompt_has_required_sections, required: true, status: pending}
fallback_behavior: If a launch control becomes recommendation_only, continue only when the current parent-selected runtime remains adequate for this low-risk, smoke-verified task; record the gap.
expected_launch_result:
  may_launch: true
  next_required_action: none
  result: Child Codex task is created with mapped launch metadata and the abstract prompt.
```

## Fixture 2: Standard Claude Code Task Or Session Creation

```yaml
fixture_id: claude-code-standard-task-or-session
runtime_target: claude_code_task_or_session_creation
execution_profile:
  task_class: implementation
  complexity: medium
  consequence: medium
  ambiguity: low
  model_tier: standard
  reasoning_effort: medium
  delegation: none
  context_policy: routed_files
  verification_policy: focused_checks
  escalation_policy: continue
  persistence_policy: durable_updates_only
launch_controls:
  model_tier: {requested: standard, status: mapped}
  reasoning_effort: {requested: medium, status: mapped}
  delegation: {requested: none, status: mapped}
child_task_prompt:
  objective: Implement the scoped change and its focused verification.
  scope: Named files only; do not broaden the public contract.
  routed_context_boundary: Selected task, decision, and implementation references; unrelated history omitted.
  verification: Run the focused checks named by the task and inspect the diff.
  escalation: Report a missing task/session launch control; pause for changed scope or a new high-consequence finding.
  durable_persistence: Persist only synthesized task state, findings, or decisions that change future work.
prelaunch_checks:
  - {check: mapping_covers_requested_model_tier, required: true, status: pending}
  - {check: mapping_covers_requested_reasoning_effort, required: true, status: pending}
  - {check: runtime_can_create_requested_task_or_session, required: true, status: pending}
  - {check: child_prompt_has_required_sections, required: true, status: pending}
fallback_behavior: If the runtime offers no task/session control, use recommendation_only only when the available session is adequate for medium consequence and focused verification; otherwise pause for review.
expected_launch_result:
  may_launch: true
  next_required_action: none
  result: Child Claude Code task or session is created with mapped launch metadata and the abstract prompt.
```

## Fixture 3: Strong Review Requirement Without Separate Launch Support

```yaml
fixture_id: strong-inline-review-fallback
runtime_target: codex_task_creation_or_claude_code_task_or_session_creation
execution_profile:
  task_class: implementation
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
launch_controls:
  model_tier: {requested: strong, status: mapped}
  reasoning_effort: {requested: high, status: mapped}
  delegation: {requested: implementation_plus_review, status: recommendation_only}
child_task_prompt:
  objective: Complete the bounded implementation slice and prepare it for review.
  scope: Routed implementation surface only; no follow-on rollout or release.
  routed_context_boundary: Selected policy, contract, and changed-surface references; unrelated runtime mappings omitted.
  verification: Run full validation for the changed surface and perform an explicit inline second-pass review if no independent child can launch.
  escalation: Report the separate-review launch gap and stop after the safe slice for review; do not broaden scope.
  durable_persistence: Persist only confirmed durable findings and the review-required task state.
prelaunch_checks:
  - {check: mapping_covers_requested_model_tier, required: true, status: pending}
  - {check: mapping_covers_requested_reasoning_effort, required: true, status: pending}
  - {check: delegation_launch_support_checked, required: true, status: pending}
  - {check: review_pause_is_represented_in_prompt, required: true, status: pending}
fallback_behavior: Use inline second-pass review only for a safely bounded slice. If independent review is materially required before any work, do not launch and request review instead.
expected_launch_result:
  may_launch: true
  next_required_action: pause_for_review
  result: Child launches with mapped model and effort; separate review is recorded as recommendation_only and the child stops after the safe slice.
```

## Fixture 4: Frontier Approval Gate Or Unavailable Control

```yaml
fixture_id: frontier-approval-or-unavailable
runtime_target: codex_task_creation_or_claude_code_task_or_session_creation
execution_profile:
  task_class: planning
  complexity: high
  consequence: irreversible
  ambiguity: high
  model_tier: frontier
  reasoning_effort: high
  delegation: human_gate
  context_policy: full_rehydrate_with_justification
  verification_policy: independent_review
  escalation_policy: request_approval
  persistence_policy: durable_updates_only
launch_controls:
  model_tier: {requested: frontier, status: approval_required}
  reasoning_effort: {requested: high, status: mapped}
  delegation: {requested: human_gate, status: approval_required}
child_task_prompt:
  objective: Prepare the irreversible or high-consequence action without executing it.
  scope: Gather only the context needed to explain the proposed action; do not perform the side effect.
  routed_context_boundary: Broader context is justified by the irreversible, high-ambiguity decision; record the justification and omitted areas.
  verification: Obtain independent review of the plan and verify the approval boundary before any side effect.
  escalation: Report launch-control gaps; request explicit approval before launch or any gated action, and block when approval or an adequate capability is unavailable.
  durable_persistence: Persist only the approved decision, durable blocker, or follow-up action; never the approval transcript.
prelaunch_checks:
  - {check: frontier_access_or_fallback_assessed, required: true, status: pending}
  - {check: approval_for_high_consequence_launch, required: true, status: pending}
  - {check: human_gate_is_represented_in_prompt, required: true, status: pending}
  - {check: independent_review_path_checked, required: true, status: pending}
approval_gate:
  required: true
  reasons: [frontier, irreversible, human_gate, request_approval]
  decision: pending
  safe_fallback: no_launch
  may_create_child: false
  next_required_action: request_approval
fallback_behavior: If the runtime mapping marks frontier unavailable, do not silently substitute a weaker task. Set may_launch false and request approval or block according to the mapping and task risk.
expected_launch_result:
  may_launch: false
  next_required_action: request_approval
  result: No child is created until required approval and an adequate runtime mapping are available; unavailable controls produce block when no safe fallback exists.
```

## Fixture Validation

A fixture passes only when its runtime projection keeps concrete values in a runtime-owned mapping, contains every child-prompt section, gives every launch control one of the four defined statuses, and preserves the original abstract profile when a mapped value fails or is unavailable. Compare the profiles with `policy.md`, fallback and stop behavior with `reassessment.md` and `runtime-adapter-contract.md`, and fixture coverage with AO-008 evaluation scenarios.
