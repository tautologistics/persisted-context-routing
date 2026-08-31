# Codex Managed Task Runtime Mapping

This runtime-owned mapping adapts abstract `execution_profile` fields to the Codex managed task environment. Concrete runtime names, tool controls, and approval mechanics are intentionally confined to this file.

Use this as an example mapping, not shared policy. The shared skill core still produces abstract profile values from `references/policy.md`; this mapping only records what the Codex runtime can apply, emulate, approval-gate, or decline after a profile already exists.

For parent tasks that can create a new Codex task before work starts, use `runtime-mappings/codex-task-launch.md`. Launch-time model and thinking controls are the enforcement point; this managed-task mapping only reports behavior once the task is already running.

Refresh this mapping against current official Codex documentation and the active Codex app host before using it, because slash commands, app-server metadata, SDK thread controls, hooks, subagents, fork behavior, and model/thinking availability can change. This mapping was refreshed on 2026-08-30 against official Codex documentation for developer slash commands, hooks, subagents, app-server, SDK thread creation, and changelog model-switching notes, plus the active Codex app task-control schema exposed to this session.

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

Within a running Codex managed task, `model_tier` is recommendation-only unless the user or a parent control plane changes the session through a documented runtime control. Official Codex documentation exposes `/model` as the composer command to choose the model for the current chat, and the changelog documents using `/model` during a session. The current Codex app connector also exposes parent-side follow-up overrides for an existing thread. These are user or parent control-plane actions, not something the running agent can silently apply to itself through shared adaptive-orchestration policy. If the agent cannot verify the current session after such a change, record `model_tier` as `unsupported` with `degradation: explicit_guidance` and use AO-032 reconciliation fallback.

If model switching is attempted by an outer launcher or future runtime hook and fails, the failure does not invalidate the `execution_profile`. Record the failed application as the reason for the unsupported field, keep the abstract tier in the result, and name the closest available safe behavior. For high-consequence, highly ambiguous, or repeatedly failing work where the available runtime is not adequate, set `effective_behavior.may_continue: false` with `next_required_action: pause_for_review` or `block`.

Within a running Codex managed task, `reasoning_effort` is emulated through the agent's working method unless the user or parent control plane changes the session through a documented runtime control. Official Codex documentation exposes `/reasoning` as the composer command to choose reasoning effort for the current chat, and `/model` can expose model-picker reasoning controls. The active Codex app connector also exposes a parent-side `thinking` override for new tasks and follow-up messages. These controls are runtime-owned; shared policy only sees whether a fresh probe or user confirmation can normalize the result. Use direct execution for `low`, explicit comparison plus focused verification for `medium`, and tradeoff analysis, failure-mode checks, and inline second-pass review for `high`. If a future Codex runtime exposes native effort controls to the running agent and a fresh probe verifies effect timing, this runtime-owned mapping may classify the field as `applied`; shared policy should not change to name that mechanism.

## Current-Session Observation And Correction

Use this section to feed `../runtime-capability-probe.md` and `../control-reconciliation.md` before substantive work when the requested abstract controls may not match the active Codex session.

| Codex surface | Runtime-owned facts | Normalized use |
| --- | --- | --- |
| `/model` | User-visible composer command for choosing the model for the current chat. The agent may ask the user to run it, but the agent should not claim it applied the switch itself unless a parent/control-plane result or later observation verifies it. | `in_session_controls.model_tier.status: user_action_required` when user interaction is needed; `effect_timing: unknown` until confirmed for the current boundary. |
| `/reasoning` | User-visible composer command for choosing reasoning effort for the current chat. It is the documented session correction path for effort, but current mapped evidence does not expose a model-visible effort field. | `in_session_controls.reasoning_effort.status: user_action_required`; verify by user confirmation or a future runtime-owned observation before treating as enforced. |
| `/status` | Official docs describe it as showing chat ID, context usage, and rate limits. It is useful for session identity and diagnostics, but it is not documented as a machine-readable active model or active reasoning-effort source. | `current_session_observation.active_model` and `active_reasoning_effort` remain `unknown` or `unavailable` unless the operator records visible model/effort evidence from another current UI/control-plane surface. |
| Hooks | Command hook input includes `session_id`, `transcript_path`, `cwd`, `hook_event_name`, and Codex-specific `model`; subagent hooks use the parent session id. The same common hook fields do not list a reasoning-effort field. | Hooks can feed `active_model` as `observable` when fresh for the current session; hooks must report `active_reasoning_effort` as `unavailable` or `unknown` unless a newer hook schema exposes it. |
| App-server `thread/read` and `thread/list` | Returned thread objects include runtime `status`; list filters expose source kinds including CLI, IDE, app-server, and subagent variants. Current docs do not document returned active model or reasoning effort in thread metadata. `thread.sessionId` identifies the live session tree root and forked threads keep the root session id. | Use app-server metadata for thread/session identity, status, source kind, and fork/session correlation; do not infer active model or effort from it. |
| Parent follow-up control | The active Codex app schema exposes `send_message_to_thread` with optional `model` and `thinking` overrides for Codex threads. This is a parent control-plane action for a follow-up request, not an in-agent self-switch. | Treat as `in_session_controls` only for an outer parent that can send the follow-up and later verify the new turn. If the current agent cannot verify effect timing, AO-032 should relaunch, ask, pause, or block according to risk. |

Do not infer active controls from the task prompt, remembered launch metadata, a model name in the UI title, or a previous mapping table. A prior launch record explains intent; it is current-session verification only when the runtime correlates it to the active session and the freshness boundary is still valid.

If the requested profile requires stronger controls and current model or reasoning effort cannot be verified, apply the AO-032 fallback:

- ask the user to confirm or change the active model/effort when that can establish the current session;
- use a parent relaunch or follow-up control when available and the requested control must be enforced before further work;
- continue only when the unknown or recommendation-only state is adequate for the task's consequence, ambiguity, and verification policy;
- otherwise set the next action to `relaunch`, `pause_for_review`, or `block`.

## Codex Subagents, Forks, And Parent-Visible Identifiers

Codex supports subagent workflows by spawning specialized agents in parallel and collecting their results in one response. Current official subagent docs state that if a subagent model or `model_reasoning_effort` is not configured, the subagent inherits the parent agent's model and reasoning effort; if a spawn request or `[agents]` default selects a model without an explicit or configured effort, the subagent uses that model's default effort. Codex also surfaces agent threads for supported clients to inspect progress or results.

| Child or parallel-work surface | Runtime-owned facts | Probe and identifier mapping |
| --- | --- | --- |
| Parent-created Codex task | `create_thread` accepts `model` and `thinking` at task creation for Codex threads. A ready task returns `threadId` and `hostId`; worktree setup may return only `clientThreadId`, which is a queued handle and must not be treated as a ready child task. | `subagent_controls.child_task.status: supported` for launch-time model/effort when the target host accepts them; `child_identifiers.child_task.parent_visibility: returned`, `identifier_state: ready` for `threadId`, or `identifier_state: queued` for `clientThreadId`. |
| Parent follow-up to existing task | `send_message_to_thread` can carry optional `model` and `thinking` overrides for Codex threads. It requires a real `threadId`; a queued `clientThreadId` is not valid input. | Treat as parent-controlled next-turn correction. It is not proof that the already-running current turn used the requested controls. |
| Forked Codex task through app connector | `fork_thread` forks the calling or named thread. Same-directory forks return a child `threadId` immediately; worktree forks can return a `clientThreadId` while setup creates the child. Forks copy completed history only; an active unfinished response is not copied. | `subagent_controls.forked_skill_or_session.status: supported` for session branching; identifiers are `returned` and `ready` for same-directory `threadId`, or `returned` and `queued` for worktree `clientThreadId`. |
| App-server fork | Official app-server docs say `thread/fork` creates a new thread id, emits `thread/started`, can include `forkedFromId`, and root/fork session identity is tracked through `thread.sessionId`. Ephemeral forks can be in-memory and may require experimental fields for paginated histories. | Use `thread.id`, `thread.sessionId`, and `forkedFromId` for correlation. Fork identity does not by itself prove model or effort controls. |
| SDK thread creation and fork | Official SDK docs show TypeScript `startThread()` and `resumeThread(threadId)`, and Python `thread_start(model=..., config={model_reasoning_effort: ...})`, `thread_resume`, and `thread_fork`. | Treat SDK-created threads as parent-created tasks when the SDK call sets controls before the run. Store the returned thread id as parent-visible only after creation succeeds. |
| Codex subagent workflow | Official docs describe subagent workflows and agent threads; current docs do not expose a parent prompt-level guarantee that every child has an independent parent-visible task id in the same shape as `create_thread`. Hooks for `SubagentStart` and `SubagentStop` use the parent `session_id`. | Record subagent child model/effort as inherited unless explicitly configured through `[agents]`, custom agent file, or spawn request and observed. Identifier visibility is `correlatable` only when the client exposes agent threads or app-server source-kind filters; otherwise `unknown`. Hooks provide parent session correlation, not independent child ids. |

When applying `delegation: implementation_plus_review`, Codex subagents may be a direct runtime path only when the current client/account/runtime can spawn and observe separate agent work with adequate controls. If that cannot be established, retain the existing inline-review fallback from the delegation prototype. Do not treat a subagent result as an independent review if the parent cannot verify that a distinct child ran or if the requested model/effort posture was required and remains unknown.

## AO-035 Parallel And Manual Child Semantics

Use `../parallel-gui-manual-handoff.md` when a running Codex task participates in a cross-runtime parallel launch plan or reports manual child handoff requirements. The managed-task mapping contributes these concrete facts to the normalized AO-035 shape:

- Parent-created Codex tasks can be programmatically dispatched only by an outer parent/control plane that can set task-creation metadata before the child starts. A ready `threadId` maps to `launch_state: created`; a setup-only `clientThreadId` maps to `launch_state: queued`.
- Codex subagent workflows are in-process parallel children. They count as programmatic dispatch only when the runtime can spawn the child and expose enough result or agent-thread evidence to distinguish that child from inline work. If the parent only receives a merged answer, result collection is supported for the parent turn but independent child identity remains unknown.
- Forked Codex tasks are child branches, not automatic control changes. Same-directory forks with a returned child id map to `created`; worktree forks with only a queued client handle map to `queued`.
- GUI model picker or composer control is a manual handoff unless a parent tool can perform it under the user's authority and verify the effect. Until the human confirms the action, the launch state is `manually_required` with `identifier_state: pending_user_action`.
- If a child appears to have started but current model or reasoning controls cannot be verified and the fallback permits continuing, record `launch_state: started_with_unknown_controls`. Do not report it as `created` unless the required controls are known or the profile explicitly allows a recommendation-only fallback.
- Progress observation, cancellation, and result collection must be recorded independently. A returned child id does not prove that progress is observable, cancellation is available, or final output can be collected without user help.

## Normalized Probe Facts For AO-034

A Codex runtime probe can normalize the current evidence as follows; concrete names and fields stay in this file or the adapter that produced them:

```yaml
capabilities:
  current_session_observation:
    active_model:
      status: supported
      observation: observable
      evidence_source: hooks_model_field_or_user_visible_control
    active_reasoning_effort:
      status: unknown
      observation: unknown
      evidence_source: no_current_documented_model_visible_effort_field
  in_session_controls:
    model_tier:
      status: user_action_required
      confirmation_required: user
      effect_timing: unknown
    reasoning_effort:
      status: user_action_required
      confirmation_required: user
      effect_timing: unknown
  subagent_controls:
    child_task:
      status: supported
      effect_timing: launch_only
    forked_skill_or_session:
      status: supported
      effect_timing: launch_only
  child_identifiers:
    child_task:
      parent_visibility: returned
      identifier_state: ready_or_queued
    forked_skill_or_session:
      parent_visibility: returned_or_correlatable
      identifier_state: ready_or_queued_or_unknown
```

If a target host supplies fresher docs, hook schemas, or app-server metadata that expose active reasoning effort, update only this runtime-owned mapping and the corresponding source check. Shared policy should continue to consume the normalized `active_reasoning_effort` status rather than any concrete Codex field name.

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
