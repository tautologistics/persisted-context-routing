# Implementation-Plus-Review Launch Strategy

Use this reference when a parent launcher maps `delegation: implementation_plus_review` into implementation followed by a separate review. It is a narrow provider-neutral strategy: the implementer may make the bounded change, the reviewer receives a separately compiled profile and prompt only after the parent reconciles implementation output into bounded review input, and the parent alone owns handoff, review-result reconciliation, and every commit, merge, push, or other side effect. It does not add a general multi-agent API, transcript store, telemetry surface, or write-capable reviewer.

Runtime-owned mappings choose concrete dispatch, identifiers, observation, and controls. Shared policy consumes only abstract child roles, bounded inputs, normalized launch decisions, and reconciliation state.

## Conceptual Operation

```text
adaptive-orchestration.prepare_implementation_plus_review(launch_directive, implementation_scope, capability_probe_result) -> implementation_plus_review_plan
```

The input directive requests `implementation_plus_review`. The parent derives separate implementer and reviewer directives from the unchanged abstract profile: the reviewer may use a review task class and its own selected profile when reassessment warrants it, but it must have its own compiled prompt and must never be treated as the implementer's self-review.

## Eligibility And Plan Shape

```yaml
implementation_plus_review_plan:
  delegation: implementation_plus_review
  execution_mode: separate_reviewer | inline_second_pass
  implementer:
    role: implementer
    scope: bounded implementation objective and explicit non-goals
    profile: independently present abstract execution_profile
    child_prompt: compiled implementer prompt
    approval_gate_may_create_child: true | false
    launch_status: pending | completed | blocked
  implementation_reconciliation:
    status: pending | reconciled | blocked
    bounded_review_input: changed surfaces, verification evidence, known gaps, and review questions | omitted
  reviewer:
    role: separate_reviewer | inline_second_pass
    profile: independently present abstract execution_profile
    child_prompt: compiled reviewer prompt | omitted
    may_write: false
    approval_gate_may_create_child: true | false | not_applicable
    launch_status: pending | completed | blocked | not_applicable
  review_reconciliation:
    status: pending | reconciled | blocked
    required_before_side_effect: true | false
  parent_may_commit_merge_or_push: true | false
  rationale: concise provider-neutral explanation
```

The implementer scope is bounded by the parent. A separate reviewer is eligible only when a fresh capability probe establishes that the runtime can launch and collect a distinct child with adequate controls. The reviewer is read-only: it may return findings, evidence, risks, and unresolved questions, but may not edit, commit, merge, push, approve, or take another side effect.

## Launch, Approval, And Handoff Boundaries

Evaluate `launch-approval-gates.md` separately before creating either child. Neither the implementer nor reviewer may be created unless its own normalized `approval_gate.may_create_child` is `true`; an implementation approval does not authorize a reviewer, a broader scope, or a relaunch.

Compile each child prompt with `child-prompt-compiler.md`. The implementer prompt names its bounded scope. Before launching the reviewer, the parent reconciles the implementation output into `bounded_review_input`: changed surfaces, verification evidence, known gaps, and precise review questions. Do not pass a raw transcript or grant the reviewer unbounded repository ownership. The reviewer prompt includes that bounded input, its own profile, and its read-only/side-effect prohibition.

The parent coordinates the handoff and collects the reviewer result. It must reconcile the review result before commit, merge, push, release, public action, or any other dependent side effect when `required_before_side_effect: true`. An implementation result or an unreconciled reviewer result is never authorization for those actions. Persist only synthesized durable findings through `project-context`; exclude raw child transcripts and provider telemetry.

## Inline Second-Pass Fallback

When independent reviewer dispatch, collection, or adequate controls are unavailable, set `execution_mode: inline_second_pass` explicitly. The parent or implementer performs a distinct second-pass review after implementation is reconciled, using an explicit reviewer profile and review questions; it is not silently folded into implementation. Set `reviewer.role: inline_second_pass`, `reviewer.child_prompt: omitted`, and `reviewer.launch_status: not_applicable`.

If true independence is materially required by the profile, consequence, verification policy, project rule, or approval decision, inline review is inadequate: keep `parent_may_commit_merge_or_push: false` and pause for review or block. Do not downgrade that requirement merely because a runtime lacks a reviewer surface.

## Runtime And Audit Boundaries

- `runtime-capability-probe.md` supplies fresh separate-child, control, result-collection, and identifier facts.
- `launch-contract.md` and `launch-approval-gates.md` govern each child before creation.
- `parallel-gui-manual-handoff.md` records concrete dispatch, identifiers, observation, cancellation, and collection without treating child output as reconciled.
- `launch-result-record.md` records each child launch decision; the parent records only synthesized reconciled review outcomes.
- Runtime mappings may choose concrete dispatch mechanics, but cannot give the reviewer write authority or bypass parent reconciliation.

## Offline Validation

`scripts/verify-implementation-plus-review-launch.mjs` performs no network calls and dispatches no task. It checks this contract, provider neutrality, pointers from launch, handoff, audit, and mappings, plus negative fixtures for reviewer launch before implementation reconciliation, a reviewer without its own profile or prompt, unreconciled review before commit/merge/push, a missing explicit inline-review fallback, approval bypass, and concrete-runtime leakage.
