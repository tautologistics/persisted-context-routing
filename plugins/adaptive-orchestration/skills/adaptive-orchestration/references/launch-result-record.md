# Launch Result And Audit Record

Use this reference after a parent launcher has made a launch decision through
`launch-contract.md` and (when applicable) `parallel-gui-manual-handoff.md`. It
defines the durable, compact `launch_result_record` that lets the parent verify
what was requested, what was mapped, what actually launched or was blocked, and
what must happen next.

The record is provider-neutral. It is the shared shape that every runtime-owned
launch result projects into: the Codex `Fallback And Result Record` block in
`runtime-mappings/codex-task-launch.md` and the Claude Code `Fallback And Result
Record` and `UI Result Record` blocks in
`runtime-mappings/claude-code-task-launch.md` each carry concrete model, thinking,
effort, alias, and identifier values; those runtime results project into this one
abstract record for audit and for post-launch reassessment.

This reference does not launch anything, does not select a profile, and does not
replace `launch-contract.md`, `child-prompt-compiler.md`,
`runtime-capability-probe.md`, `control-reconciliation.md`, or `reassessment.md`.
It only defines how the launch outcome is recorded and validated.

For `parallel_context_scan`, use `parallel-context-scan-launch.md` to record one launch decision per bounded child and to keep the parent outcome non-durable until it reconciles the collected child outputs. This record does not turn child findings into a write authorization or conclusion.

For `implementation_plus_review`, use `implementation-plus-review-launch.md` to record one launch decision per implementer or separate reviewer. The parent persists only the synthesized, reconciled review outcome; an implementation result or unreconciled review output does not authorize commit, merge, push, or another dependent side effect.

## Conceptual Operation

```text
adaptive-orchestration.record_launch_result(launch_directive, runtime_launch_result) -> launch_result_record
```

Inputs:

- `launch_directive`: the directive produced by `launch-contract.md`, carrying the
  abstract `execution_profile` and the `launch_controls` block.
- `runtime_launch_result`: the runtime-owned result block emitted by the selected
  runtime mapping after it attempted or prepared the child launch. It contains the
  concrete runtime values; this operation reads only the abstract facts and the
  parent-visible identifier from it.

Output: a single `launch_result_record` using abstract values only, suitable for
durable persistence through `project-context` as a synthesized `current_state` or
`action` update.

## Record Shape

```yaml
launch_result_record:
  schema: launch_result_record/v1
  profile_id: optional stable identifier or summary for the requested profile
  requested_profile:            # copied from launch_directive.execution_profile; never mutated
    task_class: implementation | debugging | review | planning | docs | research | validation | handoff
    complexity: low | medium | high | unknown
    consequence: low | medium | high | irreversible
    ambiguity: low | medium | high | blocked
    model_tier: small | standard | strong | frontier
    reasoning_effort: low | medium | high
    delegation: none | parallel_context_scan | implementation_plus_review | human_gate
    context_policy: <abstract value copied from the profile>
    verification_policy: <abstract value copied from the profile>
    escalation_policy: <abstract value copied from the profile>
    persistence_policy: durable_updates_only
  mapped_controls:
    model_tier:
      requested: small | standard | strong | frontier
      status: mapped | recommendation_only | approval_required | unavailable | rejected
      runtime_value_ref: opaque pointer to the runtime-owned result field | omitted
      launched_tier: small | standard | strong | frontier | unknown
      match: match | mismatch | unverified
    reasoning_effort:
      requested: low | medium | high
      status: mapped | recommendation_only | approval_required | unavailable | rejected
      runtime_value_ref: opaque pointer to the runtime-owned result field | omitted
      launched_effort: low | medium | high | unknown
      match: match | mismatch | unverified
    delegation:
      requested: none | parallel_context_scan | implementation_plus_review | human_gate
      status: mapped | recommendation_only | approval_required | unavailable | rejected
  fallback_status: none | recommendation_only | unavailable | approval_required | rejected
  approval_gate:
    required: true | false
    decision: not_required | pending | granted | denied | unavailable
    reasons: [ frontier | high_cost | irreversible | public | credentialed | destructive | high_consequence | human_gate | request_approval ]
    safe_fallback: no_launch | bounded_preparation | unsafe | not_applicable
  launch_state: created | queued | manually_required | started_with_unknown_controls | not_launched | rejected
  child_identifier:
    value_ref: parent-visible child task/session identifier or handle | omitted
    kind: ready_child | queued_handle | correlatable_handle | pending_user_action | none
    parent_visibility: returned | correlatable | not_returned | unknown
  control_mismatch:
    detected: true | false
    fields: [ model_tier | reasoning_effort ]
    detail: concise provider-neutral description of the requested-vs-launched gap
  durable_context_refs:
    - update_type: finding | decision | issue | action | non_goal | current_state | question
      summary: synthesized fact persisted through project-context
  excluded:
    raw_transcripts: excluded
    provider_telemetry: excluded_unless_synthesized
  post_launch_reassessment:
    child_reported_gap: true | false | not_applicable
    trigger: none | new_high_consequence_evidence | failed_verification | context_contradiction | changed_scope | user_correction
    parent_action: none | reassess | relaunch | pause_for_review | block
    note: a running child cannot repair its own launch controls; reconciliation and relaunch are parent-side
  next_required_action: none | ask_user | request_approval | pause_for_review | block
  rationale: concise explanation tied to task facts, project rules, consequence, ambiguity, verification availability, and launcher capability
```

## Required Fields

A record is invalid if any of these is missing or empty:

| Field | Rule |
| --- | --- |
| `requested_profile` | Every abstract `execution_profile` field, copied verbatim. `model_tier` in `small \| standard \| strong \| frontier`; `reasoning_effort` in `low \| medium \| high`. The profile is never mutated by a failed, rejected, or unavailable launch control. |
| `mapped_controls` | `model_tier` and `reasoning_effort` entries, each with a `requested` abstract value and a `status` in `mapped \| recommendation_only \| approval_required \| unavailable \| rejected`. `delegation` carries the same status vocabulary. |
| `fallback_status` | One of `none \| recommendation_only \| unavailable \| approval_required \| rejected`. |
| `approval_gate` | The compact decision from `launch-approval-gates.md`. A required `pending`, `denied`, or `unavailable` gate cannot accompany child creation unless its recorded bounded-preparation fallback is explicitly safe and does not create the gated child. |
| `launch_state` | One of the normalized states `created \| queued \| manually_required \| started_with_unknown_controls \| not_launched \| rejected` defined in `parallel-gui-manual-handoff.md` and `launch-contract.md`. Do not invent a parallel set. |
| `child_identifier` | Present. `value_ref` names a parent-visible identifier or handle, or is `omitted` with `kind: none` / `pending_user_action` when no child exists yet. A queued handle is recorded with `kind: queued_handle`, not as a ready child. |
| `next_required_action` | One of `none \| ask_user \| request_approval \| pause_for_review \| block`, the `next_required_action` vocabulary from `launch-contract.md`. `relaunch` is not a value here; it is a parent-side runtime action recorded under `post_launch_reassessment.parent_action`, consistent with `reassessment.md`. |
| `rationale` | Non-empty, tied to explicit task facts. |

## Abstraction Rules

- The record names abstract values only. `model_tier` stays in
  `small | standard | strong | frontier`, `reasoning_effort` in
  `low | medium | high`, and control status in
  `mapped | recommendation_only | approval_required | unavailable | rejected`.
- A concrete runtime value (a model name, CLI flag, thinking or effort value,
  task-chip label, alias, endpoint, or account setting) is never enumerated or
  copied into this record. It is referenced only as an opaque runtime-owned field
  through `runtime_value_ref`, which points at the runtime mapping's own result
  block rather than restating the value.
- `launched_tier` and `launched_effort` are the abstract read-back the runtime
  mapping reports for what actually launched. The runtime mapping is responsible
  for translating its concrete launched value back to an abstract tier or effort;
  this record consumes only that abstract read-back.

## Projection From Runtime Results

Each runtime mapping's result block projects into this record as follows. The
runtime mapping keeps its concrete fields; the shared record keeps only the
abstract facts.

| Runtime result field | Shared record field |
| --- | --- |
| `requested.model_tier` / `requested.reasoning_effort` | `requested_profile.*` and `mapped_controls.<control>.requested` |
| `mapped_controls.model` / `mapped_controls.thinking` / `mapped_controls.effort` (concrete) | referenced only via `mapped_controls.<control>.runtime_value_ref`; never copied |
| runtime-reported abstract read-back of what launched | `mapped_controls.<control>.launched_tier` / `launched_effort` |
| `control_status.<control>` | `mapped_controls.<control>.status` |
| `fallback_status` | `fallback_status` |
| `launch_result.child_task_id` / `launch_result.child_session_id` | `child_identifier.value_ref` (+ `kind`, `parent_visibility`) |
| `launch_result.state` | `launch_state` |
| `next_required_action` | `next_required_action` |
| `evidence.*` (documented vs runtime-observed controls) | summarized in `rationale`; raw evidence lists are not copied |

## Mismatch Flagging

For `model_tier` and `reasoning_effort`:

- If the runtime reports a `launched_tier` / `launched_effort` that differs from
  the `requested` abstract value, set that control's `match: mismatch`, set
  `control_mismatch.detected: true`, and list the control in
  `control_mismatch.fields` with a concise `detail`.
- If the runtime cannot report an abstract read-back (for example
  `launch_state: started_with_unknown_controls`), set `match: unverified`. An
  unverified control is not a silent pass: `next_required_action` and
  `post_launch_reassessment` must reflect whether that uncertainty is adequate
  for the task's consequence, ambiguity, and verification policy.
- A record that carries a differing `launched_*` value while
  `control_mismatch.detected` is `false` is invalid. Requested-vs-launched
  mismatches are always flagged.

## Post-Launch Reassessment

A running child cannot honestly repair its own launch controls. When the child
reports a launch-control gap (it was started under a weaker or unknown model or
effort than the abstract profile requires), that is a reassessment trigger for
the parent, not a fix the child can apply:

- Record `post_launch_reassessment.child_reported_gap: true` and the matching
  `trigger` from `reassessment.md`
  (`new_high_consequence_evidence`, `failed_verification`, `context_contradiction`,
  `changed_scope`, `user_correction`).
- Set `parent_action`:
  - `relaunch` when an outer launcher can create a new child with known adequate
    controls (consistent with `control-reconciliation.md` treating relaunch as a
    parent-side runtime action);
  - `reassess` when the parent recomputes the profile before deciding;
  - `pause_for_review` or `block` when neither a safe relaunch nor a safe
    continuation is available.
- The child prompt already instructs the child to report such gaps
  (`child-prompt-compiler.md` launch-control disclosure). This record is where the
  parent captures the report and its decision.

## Persistence Boundary

The record persists only synthesized durable updates through `project-context`,
following `project-context-handoff.md`:

- `excluded.raw_transcripts` is always `excluded`. Raw child or parent
  transcripts, exploratory notes, per-turn routing logs, and routine command
  output are never stored in or alongside the record.
- `excluded.provider_telemetry` is `excluded_unless_synthesized`. Provider
  token counts, latency samples, message logs, and raw usage events are not
  copied. A fact derived from them is stored only when it changes future project
  reasoning, and then only as a `finding`, `issue`, `decision`, `action`,
  `non_goal`, `current_state`, or `question` entry in `durable_context_refs`.
- A record that embeds a transcript, a message log, or a raw telemetry dump
  instead of a synthesized `durable_context_refs` entry is invalid.

The record carries the approval decision but never an approval transcript,
credential, provider telemetry, or concrete runtime approval mechanism.

For `human_gate`, use `human-gate-launch.md` to prepare and pause before the gate. This record may retain only its synthesized approved decision or open blocker; it is not an approval transcript or a dispatch authorization.

## Offline Validation

`scripts/verify-launch-result-record.mjs` is the offline checker. It performs no
network calls and dispatches no task. It:

1. confirms this reference defines the conceptual operation, the record shape, the
   required fields, the abstract-only rule, the reuse of the normalized launch
   states and `next_required_action` vocabulary, the mismatch-flagging rule, the
   running-child-cannot-repair statement with the reassessment and
   control-reconciliation pointers, and the raw-transcript/telemetry exclusion
   with the `project-context-handoff.md` pointer;
2. confirms this reference and the other shared-core policy files stay
   provider-neutral, with no concrete model names, flags, thinking or effort
   values, or task-chip labels (the `CONCRETE_RUNTIME_TOKENS` list shared with the
   sibling verify scripts);
3. confirms both runtime launch mappings point at this shared record from their
   result-record sections;
4. validates representative records and runs negative self-test fixtures proving
   that a missing required field (requested profile, mapped controls, fallback
   status, child identifier, or next action), a requested-vs-launched model or
   effort mismatch that is present but not flagged, and raw transcript or
   telemetry content included instead of a synthesized durable update each fail
   validation.

Exit code `0` means the record contract holds and every negative fixture was
correctly rejected. Exit code `1` lists the specific failures.
