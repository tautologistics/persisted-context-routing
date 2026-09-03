# Runtime Capability Probe Contract

Use this reference before a launcher maps an abstract `execution_profile` to a runtime, and before a running session claims that it can observe or change its controls. The contract is provider-neutral: it normalizes capability facts and their confidence, not concrete model values, commands, UI labels, endpoints, account state, or tool schemas.

Concrete discovery belongs in a runtime-owned mapping. A mapping may inspect its runtime's documentation, local installation, parent control plane, or visible session state, then return only this normalized result to shared orchestration policy.

## Conceptual Operation

```text
adaptive-orchestration.probe_runtime_capabilities(probe_request, probe_context) -> runtime_capability_probe_result
```

Run the probe before mapping launch controls or starting substantive work that depends on current-session controls. A launcher may reuse a fresh result only while its runtime, target, and session boundary have not changed.

Inputs:

- `probe_request`: the abstract capabilities needed for the intended operation, including whether it is a launch, current-session check, in-session change, child launch, or GUI/manual handoff.
- `probe_context`: provider-neutral facts about the runtime target, session boundary, available authority, known approvals, and the intended task's consequence, ambiguity, and verification policy.

The request must name capabilities abstractly. It must not require a shared policy caller to supply runtime-specific model aliases, flags, UI labels, environment variables, account settings, endpoints, or tool names.

## Result Shape

Return a concise `runtime_capability_probe_result`:

```yaml
probe_scope:
  operation: launch | current_session | in_session_change | child_launch | gui_manual_handoff
  target_boundary: parent | current_session | child | gui_or_manual
  substantive_work_started: true | false
observed_at: provider-neutral timestamp or sequence marker
freshness:
  status: fresh | stale | missing | unknown
  valid_for: current_operation | current_session | next_request | future_session | unknown
  invalidated_by:
    - runtime_version_change | target_change | session_change | user_setting_change | elapsed_time | unknown
capabilities:
  launch_time_controls:
    model_tier: <capability entry>
    reasoning_effort: <capability entry>
    delegation: <capability entry>
    approval_or_confirmation: <capability entry>
  current_session_observation:
    active_model: <capability entry>
    active_reasoning_effort: <capability entry>
  in_session_controls:
    model_tier: <capability entry>
    reasoning_effort: <capability entry>
  subagent_controls:
    child_task: <capability entry>
    background_agent: <capability entry>
    forked_skill_or_session: <capability entry>
  gui_manual_handoff:
    session_creation: <capability entry>
    model_tier: <capability entry>
    reasoning_effort: <capability entry>
  child_identifiers:
    child_task: <identifier entry>
    background_agent: <identifier entry>
    forked_skill_or_session: <identifier entry>
    gui_created_session: <identifier entry>
fallback:
  control_mode: enforced | recommendation_only | pause_for_review | block
  next_required_action: none | ask_user | request_approval | pause_for_review | block
  rationale: concise provider-neutral explanation
notes: optional concise limitations or normalized evidence summary
```

Every requested capability entry has this shape:

```yaml
status: supported | unavailable | approval_required | user_action_required | unknown
confirmation_required: none | user | owner | runtime | unknown
effect_timing: current_turn | next_request | future_session | launch_only | unknown | not_applicable
observation: observable | not_observable | unknown | not_applicable
evidence_freshness: fresh | stale | missing | unknown
```

`identifier entry` uses:

```yaml
status: supported | unavailable | approval_required | user_action_required | unknown
parent_visibility: returned | correlatable | not_returned | unknown
identifier_state: ready | queued | pending_user_action | unknown | not_applicable
evidence_freshness: fresh | stale | missing | unknown
```

The optional `notes` and runtime-owned source records may preserve a local explanation, but shared consumers must not depend on concrete values that the mapping used to obtain the normalized result.

## Required Semantics

### Launch-Time Controls

Report separately whether a parent can select `model_tier`, `reasoning_effort`, delegation behavior, and needed approval or confirmation before a child begins. `supported` means the runtime can enforce the requested abstract category at the launch boundary; it does not mean that the shared contract knows the runtime value used.

### Current-Session Observation

Before substantive work that depends on a stronger model tier or reasoning effort, report `active_model` and `active_reasoning_effort` independently. Their `observation` values say whether the running session can report the active control, not whether a parent could choose one for a later child.

If either value cannot be observed, use `unavailable` only when absence is established; otherwise use `unknown`. Do not infer active controls from the task prompt, a prior launch request, or a remembered UI selection.

### In-Session Controls

For each control a running session might change, record whether the session can request the change, whether confirmation is required, and when the accepted change takes effect:

- `current_turn`: the runtime confirms it affects the work already in progress.
- `next_request`: it affects the next interaction but not the active turn.
- `future_session`: it requires a relaunch or applies only after another session begins.
- `launch_only`: the running session cannot change it; a parent or new launch boundary is required.
- `unknown`: the runtime cannot establish timing safely.

A request that is merely prompt guidance is not `supported` switching. Report it as `unavailable` or `unknown` and use the fallback rules below.

### Subagents, Forks, And GUI/Manual Handoff

Report child task, background agent, forked skill or session, and GUI-created session paths independently. A runtime may support creating a child while lacking control over its model, effort, delegation, or parent-visible identifier. GUI or manual handoff must also distinguish a runtime-created session from a user action that the parent cannot complete itself.

For every child kind, the identifier entry records whether the parent receives a usable identifier immediately (`returned`), can later correlate one through a documented or observed path (`correlatable`), receives none (`not_returned`), or cannot establish the result (`unknown`). A queued or pending handle is not a ready child identifier.

Use `references/parallel-gui-manual-handoff.md` when these facts must be turned into a parallel launch or manual handoff result. In particular, a pending human click or control choice is `manually_required`, not `queued`; a queued runtime setup handle is not a ready child; and a child that appears to have started without verified control acceptance must be reported separately from a fully created child.

For `delegation: parallel_context_scan`, use `references/parallel-context-scan-launch.md` after this probe. It may dispatch only bounded independent read-only scans, and its parent reconciliation gate remains required even when this probe reports parallel support.

For `delegation: human_gate`, use `references/human-gate-launch.md` after this probe. Fresh approval capability facts can support preparation, but they are not a grant; the strategy pauses before child creation or the gated action until the existing approval gate explicitly permits the bounded scope.

## Freshness And Fallback

Treat `fresh` evidence as scoped, not permanent. A probe becomes stale when its declared invalidator occurs, including a target, session, runtime-version, user-setting, or relevant elapsed-time change. A result with `missing` or `unknown` freshness cannot be upgraded by assumption.

Before mapping a profile:

1. Use a fresh `supported` entry to map the abstract control in a runtime-owned adapter.
2. For `approval_required` or `user_action_required`, do not claim enforcement until the named confirmation or manual action completes; return the corresponding next action.
3. For `unavailable`, retain the abstract request and use `recommendation_only` only when the available execution remains adequate for the task's consequence, ambiguity, and verification policy.
4. For `stale`, `missing`, or `unknown` evidence, do not map the control as enforced. Use `recommendation_only` only for low-risk work with an adequate safe fallback; otherwise `pause_for_review` or `block` according to `references/reassessment.md`.

The probe does not reconcile a specific running session with a requested profile, compile child prompts, persist launch audit records, execute approval gates, select a delegation strategy, or perform drift checks. Use `references/control-reconciliation.md` to decide whether a running session may continue, must ask the user, should relaunch, or must pause or block after consuming the normalized current-session and in-session-control facts here. The other responsibilities remain separate follow-on work.

## Contract Boundaries

- This contract precedes `references/launch-contract.md` and supplies its `launcher_capabilities` input in normalized form.
- `references/parallel-gui-manual-handoff.md` consumes GUI/manual handoff, subagent, child-identifier, progress, cancellation, and result-collection facts when coordinating parallel child work.
- `references/control-reconciliation.md` consumes current-session observation and in-session-control probe facts when an already-running session may not match the requested profile.
- `references/runtime-adapter-contract.md` consumes runtime capability facts when applying a profile after launch; it does not turn a stale or unknown probe into enforcement.
- `references/provider-mapping.md` owns the boundary between normalized results here and concrete runtime discovery details.
- `references/reassessment.md` determines whether an inadequate fallback pauses or blocks the task.
- `references/project-context-handoff.md` remains responsible only for routed durable context, never runtime probe storage or raw probe transcripts.
