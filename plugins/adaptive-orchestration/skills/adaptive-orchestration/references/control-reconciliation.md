# In-Session Control Reconciliation

Use this reference at the start of a running session when the requested abstract `model_tier` or `reasoning_effort` may not match the active runtime controls. It reconciles an already-selected `execution_profile` with current-session observation before substantive work begins.

This contract is provider-neutral. It records abstract requested controls, normalized observation, switch attempt outcome, confirmation or user-action needs, effect timing, verification status, and the next safe action. It does not name concrete models, effort flags, commands, UI labels, environment variables, hook fields, endpoints, account settings, tool schemas, or price data.

## Conceptual Operation

```text
adaptive-orchestration.reconcile_session_controls(requested_profile, capability_probe_result, reconciliation_context) -> control_reconciliation
```

Inputs:

- `requested_profile`: the abstract `execution_profile` produced from `references/policy.md`.
- `capability_probe_result`: a fresh normalized result from `references/runtime-capability-probe.md` for `current_session` and, when correction may be needed, `in_session_change`.
- `reconciliation_context`: provider-neutral facts about whether substantive work has started, whether stronger controls may be required, available user contact, accepted fallback policy, task consequence, ambiguity, verification policy, and whether relaunch is available.

The caller must run or reuse only a fresh probe result scoped to the current session boundary. Do not infer active controls from a prompt, a previous launch directive, a remembered setting, or a runtime mapping that has not observed this session.

## Result Shape

Return a concise `control_reconciliation`:

```yaml
profile_id: optional stable identifier or summary for the requested profile
requested_profile:
  task_class: implementation | debugging | review | planning | docs | research | validation | handoff
  complexity: low | medium | high | unknown
  consequence: low | medium | high | irreversible
  ambiguity: low | medium | high | blocked
  model_tier: small | standard | strong | frontier
  reasoning_effort: low | medium | high
  verification_policy: none | smoke | focused_checks | full_validation | independent_review
observed_current_controls:
  model_tier:
    status: matches_requested | weaker_than_requested | stronger_than_requested | mismatched | unobservable | unknown
    observation: fresh | stale | missing | unknown
    source: runtime_observation | user_answer | prior_launch_record | unavailable
  reasoning_effort:
    status: matches_requested | weaker_than_requested | stronger_than_requested | mismatched | unobservable | unknown
    observation: fresh | stale | missing | unknown
    source: runtime_observation | user_answer | prior_launch_record | unavailable
observation_freshness:
  status: fresh | stale | missing | unknown
  valid_for: current_turn | next_request | current_session | future_session | unknown
  invalidated_by:
    - target_change | session_change | user_setting_change | elapsed_time | runtime_change | unknown
switch_attempt:
  model_tier:
    requested: small | standard | strong | frontier
    status: not_needed | not_attempted | attempted | accepted | rejected | unavailable | user_action_required | approval_required | unknown
    enforcement: runtime_enforced | prompt_guidance_only | not_enforced | unknown
    effect_timing: current_turn | next_request | future_session | relaunch_required | unknown | not_applicable
  reasoning_effort:
    requested: low | medium | high
    status: not_needed | not_attempted | attempted | accepted | rejected | unavailable | user_action_required | approval_required | unknown
    enforcement: runtime_enforced | prompt_guidance_only | not_enforced | unknown
    effect_timing: current_turn | next_request | future_session | relaunch_required | unknown | not_applicable
confirmation:
  required: none | user | owner | runtime | unknown
  status: not_required | pending | confirmed | denied | unavailable | unknown
verification:
  accepted_switch_verified: true | false | not_applicable | unknown
  verification_status: verified | pending | failed | unavailable | not_applicable | unknown
  evidence_freshness: fresh | stale | missing | unknown
effective_controls:
  model_tier: requested | observed | prompt_guidance_only | unknown
  reasoning_effort: requested | observed | emulated | prompt_guidance_only | unknown
  effective_timing: current_turn | next_request | future_session | relaunch_required | unknown
fallback:
  safe_to_continue: true | false
  fallback_mode: runtime_enforced | emulated | recommendation_only | ask_user | pause_for_review | relaunch | block
  rationale: concise provider-neutral explanation
next_action: continue | ask_user | request_approval | pause_for_review | relaunch | block
notes: optional concise provider-neutral limitations
```

`requested_profile` may copy only the fields needed for reconciliation. The full profile remains the source of truth.

## Decision Rules

Before substantive file edits, external side effects, irreversible actions, or conclusions that depend on stronger controls, reconcile both `model_tier` and `reasoning_effort`:

1. If the fresh probe can observe the active control and it matches or exceeds the requested abstract value, set `next_action: continue`.
2. If the active control is weaker than requested and the runtime can enforce an in-session change, attempt the change before substantive work. Continue only after the runtime confirms the accepted change and its timing is adequate for the current work.
3. If the active control is weaker than requested and the runtime requires user action or approval, ask the user or request approval before substantive work. Do not present the requested control as active until the user action is confirmed and, when possible, verified.
4. If observation is unavailable, stale, missing, or unknown, ask the user when a user answer can establish the active control. If the answer cannot be obtained or cannot be trusted for the current session boundary, use fallback behavior below.
5. If a switch is only prompt guidance, set `enforcement: prompt_guidance_only`. Prompt guidance can preserve the abstract request and work discipline, but it is not runtime-enforced model or effort control.
6. If the accepted switch affects only the next request, future session, or an unknown timing boundary, do not use it as proof that the current turn is running under the requested control.
7. If the profile calls for `frontier`, `strong` with high consequence, high ambiguity, unclear verification, repeated failed verification, or an independent-review posture, treat unknown weaker controls as inadequate unless project rules or the user explicitly accept the fallback.

For `reasoning_effort`, direct runtime enforcement is preferred when available. If no native effort control exists, emulation through visible working method is acceptable only when the task can still meet its consequence, ambiguity, and verification policy. For `model_tier`, do not claim emulation of model capability; use recommendation-only guidance unless the runtime enforces the abstract tier.

## Freshness And Verification

Observation freshness is scoped to the current session boundary. A fresh observation becomes stale when the session, target, user setting, runtime, or declared elapsed-time boundary changes. Missing or unknown freshness cannot be upgraded by assumption.

An accepted switch is verified only when the runtime, a trusted current-session observation, or a confirmed user action reports that the active control now corresponds to the requested abstract value within the required timing boundary. A prior launch record may explain intent, but it is not current-session verification unless the runtime can correlate it to the active session and the freshness scope still holds.

If verification is pending or unavailable:

- continue only when the observed or fallback control is adequate for the task's consequence, ambiguity, and verification policy;
- otherwise set `next_action: pause_for_review`, `relaunch`, or `block`;
- record `accepted_switch_verified: false` or `unknown` instead of claiming enforcement.

## Fallback Behavior

Use the lowest safe fallback:

| Condition | Required fallback |
| --- | --- |
| Active controls match or exceed the request with fresh observation | Continue. |
| Runtime enforces a switch and verifies adequate timing | Continue after recording the verified switch. |
| Runtime enforces a switch but verification is unavailable | Continue only for low-risk or explicitly accepted fallback; otherwise pause or relaunch. |
| Runtime requires user action or approval | Ask the user or request approval before substantive work; continue only after confirmation. |
| Model tier cannot be queried | Ask the user if stronger controls may be necessary; if still unknown, continue only when the unknown state is adequate for consequence, ambiguity, and verification. |
| Reasoning effort cannot be queried | Ask the user or emulate working method only when emulation can satisfy the task; otherwise pause or relaunch. |
| Requested switch is rejected or unavailable | Preserve the requested profile, record recommendation-only or unsupported behavior, and continue only if the fallback is adequate. |
| Effect timing is next request, future session, relaunch required, or unknown but current-turn strength is required | Stop current substantive work and relaunch, pause for review, or block. |
| Unknown weaker state is inadequate for consequence, ambiguity, or verification policy | Relaunch under known adequate controls when available; otherwise pause for review or block. |

`relaunch` is the preferred next action when a new task or session can be started with known adequate launch controls and the current session cannot verify or enforce them. Use `pause_for_review` when a human decision is needed about whether to accept the fallback. Use `block` when neither adequate controls nor safe fallback are available.

## Contract Boundaries

- `references/runtime-capability-probe.md` supplies normalized observation and in-session change capability facts; it does not decide whether this session may continue.
- `references/launch-contract.md` remains the preferred enforcement path before a child task or session starts.
- `references/runtime-adapter-contract.md` records applied, emulated, unsupported, or approval-required behavior after reconciliation; it must not treat unverified prompt guidance as direct enforcement.
- `references/provider-mapping.md` owns concrete discovery details and may include runtime-specific observation or switch procedures, but shared reconciliation consumes only normalized abstract facts.
- `references/reassessment.md` determines whether an inadequate fallback asks, pauses, requests approval, relaunches through an outer launcher, or blocks.
- `references/project-context-handoff.md` persists only synthesized durable outcomes; raw control observations, transcripts, and runtime telemetry should not become durable context unless they change future decisions.
