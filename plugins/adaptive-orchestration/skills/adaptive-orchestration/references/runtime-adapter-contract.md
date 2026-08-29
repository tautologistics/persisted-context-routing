# Runtime Adapter Contract

Use this reference when adapting an abstract `execution_profile` into behavior that a concrete runtime can apply, emulate, defer for approval, or decline.

The contract is provider-neutral. It describes the shape of the adapter input and result, not model names, flags, endpoints, account settings, environment variables, feature gates, or service-specific controls. Those values belong in runtime-owned mappings described by `references/provider-mapping.md`.

## Conceptual Operation

```text
adaptive-orchestration.apply_runtime_profile(execution_profile, runtime_capabilities, execution_context) -> runtime_application_result
```

Inputs:

- `execution_profile`: the abstract profile produced from `references/policy.md`.
- `runtime_capabilities`: the runtime-owned statement of which abstract fields can be enforced directly, emulated through agent behavior, routed through approval or pause controls, or not supported safely.
- `execution_context`: the current task boundary, side-effect boundary, available verification commands or reviewers, user approval state, and any runtime limitation notes already known.

The adapter must not mutate the `execution_profile`. Runtime application records the effective behavior separately so later reassessment can compare the original policy recommendation with what actually happened.

## Result Schema

Return a concise `runtime_application_result`:

```yaml
profile_id: optional stable identifier or summary for the input profile
profile_facts:
  task_class: copied from the input profile
  complexity: copied from the input profile
  consequence: copied from the input profile
  ambiguity: copied from the input profile
applied:
  - field: model_tier | reasoning_effort | delegation | context_policy | verification_policy | escalation_policy | persistence_policy
    value: abstract profile value
    behavior: provider-neutral description of the native runtime behavior used
emulated:
  - field: model_tier | reasoning_effort | delegation | context_policy | verification_policy | escalation_policy | persistence_policy
    value: abstract profile value
    behavior: provider-neutral description of the manual or instruction-level behavior used
unsupported:
  - field: model_tier | reasoning_effort | delegation | context_policy | verification_policy | escalation_policy | persistence_policy
    value: abstract profile value
    reason: provider-neutral capability gap
    degradation: explicit_guidance | inline_review | user_approval | pause | block
    behavior: closest available safe behavior, or why none exists
approval_required:
  - field: model_tier | reasoning_effort | delegation | context_policy | verification_policy | escalation_policy | persistence_policy
    value: abstract profile value
    approval_for: irreversible | destructive | credentialed | external | high_cost | public | review | missing_permission | high_consequence | other
    status: pending | granted | denied | not_available
effective_behavior:
  summary: concise provider-neutral execution behavior after adaptation
  may_continue: true | false
  next_required_action: none | ask_user | request_approval | pause_for_review | block
rationale: concise explanation tied to explicit task facts, project rules, blockers, consequence, ambiguity, or verification availability
```

Rules:

- Copy `task_class`, `complexity`, `consequence`, and `ambiguity` into `profile_facts`; they are assessment facts, not runtime controls.
- Every runtime-control `execution_profile` field must be represented once in `applied`, `emulated`, `unsupported`, or `approval_required`.
- Use `applied` only when the runtime can enforce the profile field directly.
- Use `emulated` when direct enforcement is missing but the agent can safely approximate the intent through visible working method, instructions, sequencing, or manual checks.
- Use `approval_required` when the field cannot be completed until a user, reviewer, owner, or permission boundary is satisfied.
- Use `unsupported` when neither direct enforcement nor safe emulation is available. Every unsupported entry must include a degradation and effective behavior.
- When `delegation: human_gate` is selected, the adapter must stop before irreversible, destructive, credentialed, external, high-cost, public, or otherwise high-consequence side effects until the needed approval is granted.
- Cite `profile_facts` in `rationale` when they affect application.
- `effective_behavior.may_continue` must be `false` when the required degradation is `user_approval`, `pause`, or `block` and the required approval or review has not happened.

## Degradation Policy

Unsupported capabilities degrade according to `references/reassessment.md` and the profile's `escalation_policy`.

| Unsupported field or outcome | Required degradation |
| --- | --- |
| `model_tier` cannot be enforced | Keep the abstract tier as explicit guidance and continue only if the selected task can proceed safely under the available runtime. |
| `reasoning_effort` cannot be enforced | Emulate through visible working method, tighter self-review, and verification discipline; mark unsupported only if the runtime cannot support the necessary work. |
| `delegation: parallel_context_scan` cannot be enforced | Emulate with a sequential focused scan or degrade to explicit guidance if latency is the only loss. |
| `delegation: implementation_plus_review` cannot be enforced | Emulate with an inline second-pass review before handoff; if independent review is materially required, degrade to `pause`. |
| `delegation: human_gate` cannot be enforced | Degrade to `user_approval`; do not continue past irreversible, destructive, credentialed, external, high-cost, public, or otherwise high-consequence side effects until approval is granted. |
| `context_policy` cannot be satisfied | Use the narrowest available context and state the limitation; degrade to `block` when required context is unavailable and no safe assumption exists. |
| `verification_policy` cannot be satisfied | Run the closest available focused check and state the gap; degrade to `pause` or `block` when missing verification would make the result unsafe or unacceptable. |
| `escalation_policy: ask_clarifying_question` cannot be enforced | Ask the user directly; if that is impossible, degrade to `block`. |
| `escalation_policy: request_approval` cannot be enforced | Request approval directly; if approval cannot be requested or recorded, degrade to `block`. |
| `escalation_policy: pause_for_review` cannot be enforced | Stop after the safe slice and state the review requirement; do not broaden scope until review happens. |
| `escalation_policy: block` cannot be enforced | Stop and state the missing requirement. |
| `persistence_policy: durable_updates_only` cannot be persisted automatically | Return durable updates explicitly for the caller or user to persist; do not store raw transcripts as a substitute. |

Do not treat unsupported runtime enforcement as a failed assessment. The `execution_profile` remains valid; the adapter result records how close the runtime came to applying it.

## Model And Reasoning Application Policy

After an `execution_profile` is produced, the runtime adapter applies `model_tier` and `reasoning_effort` as runtime-control fields. The adapter must preserve the original profile and record effective behavior separately.

Classify each field with the lowest truthful status:

- `applied`: the runtime can directly enforce the abstract value through a native selection, setting, launch profile, or execution control.
- `emulated`: the runtime cannot directly enforce the value, but the agent or wrapper can visibly approximate the intended behavior through work sequencing, deeper analysis, tighter self-review, or verification discipline.
- `unsupported`: the runtime cannot directly enforce or safely emulate the value. Record the abstract recommendation, the capability gap, and the closest available safe behavior.
- `approval_required`: applying the value depends on a user, reviewer, owner, permission, account, cost, or side-effect gate.

For `model_tier`, direct enforcement means the runtime can run the task under a capability level that corresponds to the abstract tier. If direct model switching is unavailable or an attempted switch fails, keep the profile valid, classify the field as `unsupported` with `degradation: explicit_guidance`, and record the closest available behavior. Continue only when the current runtime is adequate for the assessed complexity, consequence, ambiguity, and verification policy; otherwise set `next_required_action` to `pause_for_review` or `block`.

For `reasoning_effort`, direct enforcement means the runtime can set an effort level that corresponds to the abstract value. If no direct setting exists, prefer `emulated` when the agent can approximate the value through visible working method: direct execution for `low`, comparison and focused verification for `medium`, and explicit tradeoff analysis, failure-mode checks, and second-pass review for `high`. Use `unsupported` only when the runtime cannot support the necessary work discipline, context access, or verification posture.

Model switching or effort-setting failures are runtime application failures, not profile-selection failures. They should not trigger reassessment by themselves unless the fallback changes task risk, verification availability, ambiguity, or ability to continue safely. The `runtime_application_result.effective_behavior.summary` should state the closest available behavior in provider-neutral terms.

## Evaluation Compatibility

Use `references/evaluation.md` as the portable fixture set for adapter design:

- Scenarios 1 through 4 should produce `runtime_application_result` entries that can apply or emulate ordinary profile fields without introducing provider-specific values.
- Scenario 5 must classify missing model switching and separate subagent support as unsupported or emulated fields, preserve the abstract `model_tier: strong` recommendation, emulate `implementation_plus_review` with inline review when no independent subagent is available, and honor `pause_for_review` before broader follow-on work.

Adapter checks fail if they copy concrete model names, runtime flags, endpoint names, account settings, environment variables, service-specific settings, or provider-specific feature labels into shared `SKILL.md`, `references/policy.md`, `references/reassessment.md`, or `references/project-context-handoff.md`.
