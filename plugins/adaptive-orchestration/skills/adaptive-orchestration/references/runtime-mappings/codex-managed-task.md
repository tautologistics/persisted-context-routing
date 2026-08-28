# Codex Managed Task Runtime Mapping

This runtime-owned mapping adapts abstract `execution_profile` fields to the Codex managed task environment. Concrete runtime names, tool controls, and approval mechanics are intentionally confined to this file.

Use this as an example mapping, not shared policy. The shared skill core still produces abstract profile values from `references/policy.md`; this mapping only records what the Codex runtime can apply, emulate, approval-gate, or decline after a profile already exists.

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
| `delegation` | `implementation_plus_review` | `unsupported` | The runtime cannot assume an independent reviewer is present. | Use `degradation: inline_review`: finish the safe slice, perform an explicit second-pass review against the profile and acceptance criteria, then report the review gap. If independent review is materially required, set `next_required_action: pause_for_review`. |
| `delegation` | `human_gate` | `approval_required` | Stop before the gated action and ask the user for approval or review. | If approval cannot be requested or recorded, set `next_required_action: block`. |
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

## Application Result Pattern

Every adapted profile must return the AO-009 `runtime_application_result` shape and classify each runtime-control field exactly once.

Use this runtime-specific interpretation for result entries:

- `applied`: Codex can directly enforce the field with available task controls.
- `emulated`: Codex cannot enforce the field directly, but the agent can visibly approximate the intent through sequencing, instructions, checks, or review.
- `unsupported`: Codex lacks the direct capability and the result must record an explicit degradation such as `explicit_guidance`, `inline_review`, `pause`, or `block`.
- `approval_required`: user, reviewer, permission, or sandbox approval is needed before continuing past that field's gate.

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
