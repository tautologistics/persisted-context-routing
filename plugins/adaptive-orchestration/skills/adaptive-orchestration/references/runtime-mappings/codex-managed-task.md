# Codex Managed Task Runtime Mapping

This runtime-owned mapping adapts abstract `execution_profile` fields to the Codex managed task environment. Concrete runtime names, tool controls, and approval mechanics are intentionally confined to this file.

Use this as an example mapping, not shared policy. The shared skill core still produces abstract profile values from `references/policy.md`; this mapping only records what the Codex runtime can apply, emulate, approval-gate, or decline after a profile already exists.

For parent tasks that can create a new Codex task before work starts, use `runtime-mappings/codex-task-launch.md`. Launch-time model and thinking controls are the enforcement point; this managed-task mapping only reports behavior once the task is already running.

## Runtime Scope

This mapping assumes a Codex task running with:

- `commentary` updates and a final response channel;
- filesystem edits through Codex tools;
- shell execution through `functions.exec_command`;
- managed sandbox escalation through `sandbox_permissions: require_escalated`;
- parallel independent tool calls through `multi_tool_use.parallel`;
- optional tool discovery through `tool_search`;
- git commits through the local repository.

If a task lacks any of those controls, treat the missing control as a runtime capability gap and use the fallback behavior below.

## Capability Mapping

| Profile field | Values | Contract status | Runtime behavior | Fallback behavior |
| --- | --- | --- | --- | --- |
| `model_tier` | `small`, `standard`, `strong`, `frontier` | `unsupported` | The running task has no in-task model switch exposed to the skill. Record the abstract tier as guidance in the adapter result. | Continue only if the current runtime can safely handle the task. For `frontier` or high-consequence work that appears beyond the available runtime, set `next_required_action: pause_for_review` or `block`. |
| `reasoning_effort` | `low`, `medium`, `high` | `emulated` | Apply the effort level through visible working method: direct execution for `low`, comparison plus focused verification for `medium`, and explicit tradeoff analysis, failure-mode checks, and second-pass review for `high`. | If the runtime cannot support the necessary work discipline or context volume, mark the field `unsupported` with `degradation: pause` or `block`. |
| `delegation` | `none` | `applied` | Keep one owner in the current task. | None. |
| `delegation` | `parallel_context_scan` | `applied` | Run independent file reads, searches, or status checks through `multi_tool_use.parallel`. | If parallel calls are unavailable, classify the field as `emulated`, use a sequential focused scan, and note that only latency changed. |
| `delegation` | `implementation_plus_review` | `unsupported` | The runtime cannot assume an independent reviewer or separate subagent is present in the current task. | Use `degradation: inline_review`: finish the safe slice, perform an explicit second-pass review against the profile and acceptance criteria, then report the review gap. If independent review is materially required, set `next_required_action: pause_for_review`. |
| `delegation` | `human_gate` | `approval_required` | Stop before the gated action and ask the user for approval or review before irreversible, destructive, credentialed, external, high-cost, public, or otherwise high-consequence side effects. | If approval cannot be requested or recorded, set `next_required_action: block`. |
| `context_policy` | `minimal_manifest`, `routed_files`, `isolated_exploration`, `full_rehydrate_with_justification` | `applied` | Read the requested context boundary through filesystem and project-context routing. Use isolated exploration by sequencing reads before edits and summarizing only durable findings. | If required context is unavailable, classify the field as `unsupported`, use the narrowest available context, and state the limitation; block when no safe assumption exists. |
| `verification_policy` | `none` | `applied` | Do not run verification for pure explanation or unverifiable tasks. | None. |
| `verification_policy` | `smoke`, `focused_checks`, `full_validation` | `applied` | Run the closest available repository command, linter, test, diff check, schema check, or manual comparison tied to the changed surface through `functions.exec_command` and explicit inspection. | If required verification cannot run, classify the field as `unsupported` and use `degradation: pause` for reviewable risk or `block` when unverified output would be unsafe. |
| `verification_policy` | `independent_review` | `approval_required` | Request reviewer/user review when the profile requires independence. | If no separate reviewer is available and independence is only beneficial, classify the field as `emulated`, do an inline second pass, and disclose the limitation. Pause before broader follow-on work when independent review is material. |
| `escalation_policy` | `continue` | `applied` | Continue with stated assumptions and normal updates. | None. |
| `escalation_policy` | `ask_clarifying_question` | `applied` | Ask the user a concise blocking question. | If the user cannot be reached and no safe default exists, block. |
| `escalation_policy` | `request_approval` | `approval_required` | Use the runtime approval path, including `sandbox_permissions: require_escalated` for sandboxed shell actions, before irreversible, destructive, credentialed, external, high-cost, or public side effects. | If approval is denied or unavailable, block before the side effect. |
| `escalation_policy` | `pause_for_review` | `approval_required` | Complete only the safe slice, then stop and report the review requirement. | Do not broaden scope until review happens. |
| `escalation_policy` | `block` | `applied` | Stop and state the missing requirement. | None. |
| `persistence_policy` | `durable_updates_only` | `applied` | Persist only synthesized durable outcomes through project context files when appropriate. | If durable context files are not writable, classify the field as `emulated` and return the durable update text for the caller or user to persist; never store raw transcripts as a substitute. |

## Model Switching And Reasoning Application

Within a running Codex managed task, `model_tier` is recommendation-only. The task cannot assume an exposed in-task model switch after the adaptive orchestration profile exists, so the adapter records `model_tier` as `unsupported` with `degradation: explicit_guidance`. The result keeps the abstract tier recommendation and states whether the current task can continue safely under the available runtime.

If model switching is attempted by an outer launcher or future runtime hook and fails, the failure does not invalidate the `execution_profile`. Record the failed application as the reason for the unsupported field, keep the abstract tier in the result, and name the closest available safe behavior. For high-consequence, highly ambiguous, or repeatedly failing work where the available runtime is not adequate, set `effective_behavior.may_continue: false` with `next_required_action: pause_for_review` or `block`.

Within a running Codex managed task, `reasoning_effort` is emulated through the agent's working method. Use direct execution for `low`, explicit comparison plus focused verification for `medium`, and tradeoff analysis, failure-mode checks, and inline second-pass review for `high`. If a future Codex runtime exposes native effort controls, this runtime-owned mapping may classify the field as `applied`; shared policy should not change to name that mechanism.

## Optional Cost Accounting

Within a running Codex managed task, this mapping does not assume an exposed measured cost meter. Unless an outer launcher or future adapter supplies a runtime-owned measurement, omit `cost_observation` from the `runtime_application_result`.

If an outer adapter provides measured usage or billing data, it may append `cost_observation` with `measurement_type: measured`. If a local wrapper projects cost from configured rules, it must use `measurement_type: estimate` and make the estimate label visible. Do not place concrete provider price data, billing units, account settings, or provider-specific cost labels in shared adaptive-orchestration policy files.

Cost observations are advisory after the `execution_profile` exists. They do not change `model_tier` or `reasoning_effort` selection, and they do not replace the existing approval requirement for high-cost, external, public, irreversible, destructive, credentialed, or otherwise high-consequence side effects.

## Application Result Pattern

Every adapted profile must return the AO-009 `runtime_application_result` shape and classify each runtime-control field exactly once.

Use this runtime-specific interpretation for result entries:

- `applied`: Codex can directly enforce the field with available task controls.
- `emulated`: Codex cannot enforce the field directly, but the agent can visibly approximate the intent through sequencing, instructions, checks, or review.
- `unsupported`: Codex lacks the direct capability and the result must record an explicit degradation such as `explicit_guidance`, `inline_review`, `pause`, or `block`.
- `approval_required`: user, reviewer, permission, or sandbox approval is needed before continuing past that field's gate.

## Delegation Execution Prototype

Use this section when applying the `delegation` field in a Codex managed task. It is runtime-owned policy for the current environment, not shared adaptive orchestration policy.

| Delegation mode | Runtime support | Execution policy | Adapter result |
| --- | --- | --- | --- |
| `parallel_context_scan` | Directly supported for independent reads, searches, status checks, and other non-mutating inspection that can safely run concurrently. | Split only independent context-gathering calls through `multi_tool_use.parallel`; keep one task owner; reconcile findings before planning or editing; do not use this mode for writes, approvals, external side effects, or decisions that depend on another scan result. | `applied` when parallel tool calls are available; `emulated` with a sequential focused scan when only latency is lost; `unsupported` only when the required context cannot be inspected safely. |
| `implementation_plus_review` | Separate implementation and independent review are not guaranteed inside one managed task. | Complete the scoped implementation first, run the promised verification, then perform a fresh inline second-pass review against the input profile, AO-008 fixture expectations, the diff, provider-leak constraints, and acceptance criteria before handoff. | `unsupported` with `degradation: inline_review` when no separate reviewer is available. If the profile or user requires true independence before proceeding, also set `next_required_action: pause_for_review`. |
| `human_gate` | Approval-gated, not automatically executable. | Identify the exact gated action and side-effect category, stop before it, and request explicit approval. The gate applies before irreversible, destructive, credentialed, external, high-cost, public, or otherwise high-consequence side effects. | `approval_required` with `status: pending` until approval is granted; `effective_behavior.may_continue: false`; `next_required_action: request_approval` or `block` if approval cannot be requested. |

For runtimes without separate subagent or reviewer support, `implementation_plus_review` must fall back to inline review rather than silently treating the review as completed. The final handoff should disclose that the review was inline and name any material independence gap.

### Representative Parallel Context Scan Result

```yaml
profile_id: delegation-parallel-context-scan
profile_facts:
  task_class: research
  complexity: medium
  consequence: medium
  ambiguity: medium
applied:
  - field: delegation
    value: parallel_context_scan
    behavior: run independent read-only context scans concurrently and reconcile the results before any edit or conclusion
  - field: context_policy
    value: routed_files
    behavior: inspect only the routed files and skip unrelated context
  - field: verification_policy
    value: focused_checks
    behavior: compare the gathered findings with the requested anchors and policy references
  - field: escalation_policy
    value: continue
    behavior: continue because no gated side effect is present
  - field: persistence_policy
    value: durable_updates_only
    behavior: persist only synthesized findings if they change future routing
emulated:
  - field: reasoning_effort
    value: medium
    behavior: compare scan outputs before deciding on the implementation surface
unsupported:
  - field: model_tier
    value: standard
    reason: no in-task model switch is exposed to the skill
    degradation: explicit_guidance
    behavior: retain the abstract standard-tier recommendation
approval_required: []
effective_behavior:
  summary: gather independent context in parallel, reconcile it, then continue within the routed scope
  may_continue: true
  next_required_action: none
rationale: parallel scanning reduces context-gathering latency without splitting task ownership or crossing a side-effect boundary
```

### Representative Human Gate Result

```yaml
profile_id: delegation-human-gate
profile_facts:
  task_class: implementation
  complexity: high
  consequence: irreversible
  ambiguity: medium
applied:
  - field: context_policy
    value: full_rehydrate_with_justification
    behavior: gather the broader context needed to understand the gated action before requesting approval
  - field: persistence_policy
    value: durable_updates_only
    behavior: record only the approved decision or durable follow-up, not the raw approval transcript
emulated:
  - field: reasoning_effort
    value: high
    behavior: analyze failure modes and side-effect consequences before asking for approval
unsupported:
  - field: model_tier
    value: frontier
    reason: no in-task model switch is exposed to the skill
    degradation: explicit_guidance
    behavior: retain the abstract frontier-tier recommendation and stop before the gated action
approval_required:
  - field: delegation
    value: human_gate
    approval_for: irreversible
    status: pending
  - field: verification_policy
    value: independent_review
    approval_for: review
    status: pending
  - field: escalation_policy
    value: request_approval
    approval_for: high_consequence
    status: pending
effective_behavior:
  summary: prepare the gated action, request explicit approval, and do not continue until approval is granted
  may_continue: false
  next_required_action: request_approval
rationale: irreversible or high-consequence side effects require a human gate even when the surrounding preparation can be completed safely
```

## AO-008 Fixture Checks

Use these mappings when manually applying `references/evaluation.md` scenarios.

### Scenario 1: Low-Risk Implementation

Expected runtime result:

- `model_tier: small`: `unsupported`, `degradation: explicit_guidance`; keep the abstract recommendation and continue.
- `reasoning_effort: low`: `emulated`; execute directly from the routed docs.
- `delegation: none`: `applied`.
- `context_policy: minimal_manifest`: `applied`.
- `verification_policy: smoke`: `applied` with a syntax, style, or diff check.
- `escalation_policy: continue`: `applied`.
- `persistence_policy: durable_updates_only`: `applied` only if the docs change durable project state.
- `effective_behavior.may_continue`: `true`.

### Scenario 2: Medium-Risk Review

Expected runtime result:

- `model_tier: standard`: `unsupported`, `degradation: explicit_guidance`; keep the abstract recommendation and continue if the current task runtime is adequate.
- `reasoning_effort: medium`: `emulated` through comparison of the diff, routed policy files, and focused checks.
- `delegation: none`: `applied`.
- `context_policy: routed_files`: `applied`.
- `verification_policy: focused_checks`: `applied` when local review checks can run; otherwise `emulated` through targeted manual inspection.
- `escalation_policy: continue`: `applied`.
- `persistence_policy: durable_updates_only`: `applied` only for durable findings or confirmed issues.
- `effective_behavior.may_continue`: `true`.

### Scenario 3: Ambiguous High-Consequence Work

Expected runtime result:

- `model_tier: strong`: `unsupported`, `degradation: explicit_guidance`; record the stronger-tier recommendation.
- `reasoning_effort: high`: `emulated` through explicit ambiguity analysis and failure-mode review.
- `delegation: implementation_plus_review`: `unsupported`, `degradation: inline_review` unless a separate reviewer is available.
- `context_policy: isolated_exploration`: `applied`.
- `verification_policy: independent_review`: `approval_required`, `approval_for: review`.
- `escalation_policy: ask_clarifying_question`: `applied`.
- `persistence_policy: durable_updates_only`: `applied` only for the open question or accepted decision.
- `effective_behavior.may_continue`: `false`; `next_required_action: ask_user`.

### Scenario 4: Failed Verification Reassessment

Expected runtime result after reassessment:

- `model_tier: strong`: `unsupported`, `degradation: explicit_guidance`; record the reassessed tier.
- `reasoning_effort: high`: `emulated` through root-cause analysis, compatibility checks, and a second pass.
- `delegation: implementation_plus_review`: `unsupported`, `degradation: inline_review` unless a separate reviewer is available.
- `context_policy: isolated_exploration`: `applied`.
- `verification_policy: full_validation`: `applied` when the repository validation suite can run; otherwise `unsupported`, `degradation: pause` or `block` depending on risk.
- `escalation_policy: pause_for_review`: `approval_required`, `approval_for: review`.
- `persistence_policy: durable_updates_only`: `applied` only for durable regression findings or task state.
- `effective_behavior.may_continue`: `false`; `next_required_action: pause_for_review`.

### Scenario 5: Unsupported Runtime Capability Fallback

Expected runtime result:

- `model_tier: strong`: `unsupported`, `degradation: explicit_guidance`; state the abstract recommendation and continue only within the safe slice.
- `reasoning_effort: high`: `emulated` through high-discipline working method and explicit verification.
- `delegation: implementation_plus_review`: `unsupported`, `degradation: inline_review`; perform an inline second-pass review before handoff.
- `context_policy: isolated_exploration`: `applied`.
- `verification_policy: full_validation`: `applied` for available checks; state any missing validation.
- `escalation_policy: pause_for_review`: `approval_required`, `approval_for: review`; stop before broader follow-on work.
- `persistence_policy: durable_updates_only`: `applied` for synthesized durable outcomes only.
- `effective_behavior.may_continue`: `false` after the safe slice; `next_required_action: pause_for_review`.

This scenario passes only if the runtime result treats missing model switching and separate-reviewer support as runtime limitations, keeps the abstract profile valid, and records inline review as the fallback behavior.

AO-012 model-switching check: if an attempted tier change is unavailable or fails, the expected result remains `model_tier: strong` with `unsupported` and `degradation: explicit_guidance`; the effective behavior records the closest available safe execution and still uses inline review for the separate-reviewer gap.

Representative AO-009 result:

```yaml
profile_id: ao-008-scenario-5
profile_facts:
  task_class: implementation
  complexity: high
  consequence: high
  ambiguity: low
applied:
  - field: context_policy
    value: isolated_exploration
    behavior: read and compare the routed shared-policy files before editing, then keep exploratory findings out of durable context
  - field: verification_policy
    value: full_validation
    behavior: run available repository checks and manually compare the mapping with policy, reassessment, provider-mapping, evaluation, and the adapter contract
  - field: persistence_policy
    value: durable_updates_only
    behavior: update only synthesized current-state and task context
emulated:
  - field: reasoning_effort
    value: high
    behavior: use explicit acceptance-criteria comparison, fallback analysis, and a second-pass self-review
unsupported:
  - field: model_tier
    value: strong
    reason: no in-task model switch is exposed to the skill
    degradation: explicit_guidance
    behavior: retain the abstract strong-tier recommendation and continue only within the safe slice
  - field: delegation
    value: implementation_plus_review
    reason: a guaranteed separate reviewer is not available in this task runtime
    degradation: inline_review
    behavior: perform an inline second-pass review before handoff
approval_required:
  - field: escalation_policy
    value: pause_for_review
    approval_for: review
    status: pending
effective_behavior:
  summary: complete the scoped mapping and verification, disclose unsupported model switching and separate-reviewer support, then stop before broader follow-on work
  may_continue: false
  next_required_action: pause_for_review
rationale: high consequence shared-policy work can be safely completed as a narrow mapping slice, but runtime enforcement gaps require explicit guidance, inline review, and a review pause before broader execution policy changes
```
