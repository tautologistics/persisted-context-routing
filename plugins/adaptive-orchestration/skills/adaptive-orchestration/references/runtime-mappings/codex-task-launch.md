# Codex Task Launch Mapping

This runtime-owned mapping adapts a launch directive into Codex task creation controls. Concrete Codex model names, thinking values, and task creation fields are intentionally confined to this file.

Refresh this mapping against the current Codex host before using it, because available models and supported reasoning efforts can change by host and account.

This mapping was refreshed on 2026-08-30 against official Codex documentation for developer slash commands, app-server, SDK thread creation, subagents, hooks, and changelog model-switching notes, plus the active Codex app task-control schema exposed to this session.

## Runtime Mapping Schema Conformance

This mapping conforms to `../runtime-mapping-schema.md`. A launcher must pass this block through `scripts/verify-runtime-mapping-schema.mjs` before using the mapping as a launch-control source.

```yaml
# runtime-mapping-conformance
runtime_mapping_schema_version: 1
refresh_metadata:
  last_refreshed: 2026-08-30
  sources:
    - Official Codex documentation for developer slash commands, app-server, SDK thread creation, subagents, hooks, and changelog model-switching notes
    - Active Codex app task-control schema exposed to this session
  drift_review: Available models and supported reasoning efforts change by host and account; re-verify model names and thinking values against the active host before a version-sensitive launch.
model_tier_coverage: [small, standard, strong, frontier]
reasoning_effort_coverage: [low, medium, high]
fallback_rules: Defined in "Creation Policy" and "Fallback And Result Record"; the abstract execution_profile is preserved, pending gates are approval_required, rejected pairs are recorded as rejected, and missing required mappings fail validation before launch.
host_account_overrides: supported
```

## Mapping Refresh Procedure

Before a version-sensitive or high-risk launch, re-check the active host's
task-creation schema for model and thinking fields, supported model and
thinking combinations, task identifier states, and any current-session or
GUI-control boundaries used by this mapping. Re-check the Codex-owned
documentation sources named in `refresh_metadata`, then update this mapping's
runtime-owned source references, date, and drift review. Run
`../mapping-drift-checks.md` after the existing schema check; stale, missing,
or unknown freshness is never mapped enforcement, and high-risk work pauses or
blocks under the shared fallback contract.

## Runtime Scope

This mapping assumes a parent Codex task can create a new Codex task with:

- a project or projectless target;
- a prompt and title;
- optional `model` override;
- optional `thinking` override.

If the active host does not expose these controls, classify the corresponding launch control as `recommendation_only` or `unavailable`.

## Launch Control Mapping

Current Codex host mapping:

| Abstract field | Abstract value | Codex launch value | Launch status | Notes |
| --- | --- | --- | --- | --- |
| `model_tier` | `small` | `gpt-5.4-mini` | `mapped` | Small, fast coding task model. |
| `model_tier` | `standard` | `gpt-5.6-terra` | `mapped` | Balanced default for everyday repository work. |
| `model_tier` | `strong` | `gpt-5.5` | `mapped` | Stronger choice for complex coding, research, and review. |
| `model_tier` | `frontier` | `gpt-5.6-sol` | `mapped` | Highest-capability available launch target on this host. |
| `reasoning_effort` | `low` | `low` | `mapped` | Use for direct, low-risk work. |
| `reasoning_effort` | `medium` | `medium` | `mapped` | Default focused-reasoning launch posture. |
| `reasoning_effort` | `high` | `high` | `mapped` | Use for high complexity, consequence, ambiguity, or verification risk. |

Codex also exposes stronger thinking values on some models. A mapping may choose `xhigh`, `max`, or `ultra` only when a profile's consequence, ambiguity, repeated verification failure, or user instruction justifies exceeding the shared `high` abstraction and the selected model supports that value.

## Creation Policy

When the user or parent launcher has authorized adaptive orchestration to control the child task launch, set the concrete `model` and `thinking` values before creating the task. Do not ask the child task to upgrade itself after launch as a substitute for model or thinking launch controls.

If a requested launch value is unavailable:

- keep the abstract `execution_profile` unchanged;
- record the unavailable control in the launch directive;
- include the intended abstract tier and effort in the child prompt;
- launch only if the fallback is adequate for the task's consequence, ambiguity, and verification policy;
- otherwise set `effective_launch.may_launch: false` with `next_required_action: pause_for_review` or `block`.

## Parent-Side Task Launch Adapter

This is the executable parent-side adapter surface for a launcher that has already produced a valid abstract `launch_directive`. It is intentionally located in this Codex-owned mapping because it names the Codex task-creation control. It does not change a child task's model or thinking after creation.

### Inputs And Preconditions

The parent supplies:

- the `launch_directive` from `references/launch-contract.md`;
- a Codex project target resolved by the parent through the task-creation surface; and
- an optional title.

Before dispatch, the parent must:

1. Confirm that `effective_launch.may_launch` is `true`.
2. Normalize this runtime's approval mechanism through `../launch-approval-gates.md` and confirm that `approval_gate.may_create_child` is `true`. A pending, denied, or unavailable required gate does not permit task creation; use its `request_approval`, `pause_for_review`, or `block` result instead.
3. Confirm that the requested tier and effort have entries in the table above and that both controls have status `mapped`.
4. Confirm that `child_task_prompt` contains the portable sections required by `references/launch-directive-fixtures.md`: Objective, Scope, Routed context boundary, Selected execution profile, Verification, Escalation, and Durable persistence.
5. Keep concrete launch values out of that prompt. They are task-creation metadata, not child instructions.

When the parent is creating repository work in a worktree, omit `startingState` unless the user explicitly selected a different ref. That starts the child from the saved project's default branch. The caller must first resolve a project target that is a Git repository; use a projectless target only for non-repository work.

### Mapped Launch Invocation

After the checks pass, the parent creates the child with both mapped controls in the *same* task-creation request:

```javascript
const mappedModel = directive.launch_controls.model_tier.runtime_value;
const mappedThinking = directive.launch_controls.reasoning_effort.runtime_value;

const child = await tools.codex_app__create_thread({
  title,
  model: mappedModel,
  thinking: mappedThinking,
  prompt: directive.child_task_prompt,
  target: {
    type: "project",
    projectId,
    environment: { type: "worktree" },
  },
});
```

The launch result is either a ready child `threadId` or a queued `clientThreadId`. The parent records whichever identifier was returned; a queued client identifier is not treated as a ready child task. This adapter does not send a follow-up message to set model or thinking, because those are launch-time controls.

### Fallback And Result Record

This runtime-owned result projects into the shared durable audit record in `../launch-result-record.md`; the abstract profile, control statuses, approval-gate decision, fallback status, child identifier, and next action are recorded there without the concrete `model` and `thinking` values. This mapping owns its concrete approval mechanics and projects only the normalized result from `../launch-approval-gates.md`.

The parent records a compact runtime-owned result after every launch decision:

```yaml
runtime_target: codex_task_creation
requested:
  model_tier: <abstract requested tier>
  reasoning_effort: <abstract requested effort>
mapped_controls:
  model: <concrete mapped value or omitted>
  thinking: <concrete mapped value or omitted>
control_status:
  model_tier: mapped | recommendation_only | approval_required | unavailable
  reasoning_effort: mapped | recommendation_only | approval_required | unavailable
fallback_status: none | recommendation_only | unavailable | approval_required
launch_result:
  child_task_id: <threadId or clientThreadId when created>
  state: created | queued | manually_required | started_with_unknown_controls | not_launched | rejected
next_required_action: none | ask_user | request_approval | pause_for_review | block
```

If the parent capability check shows that either member of the requested model/thinking pair is unavailable, it keeps the abstract profile unchanged and marks that control `unavailable`. It may downgrade only to `recommendation_only` when the current parent-selected runtime is demonstrably adequate for the task's consequence, ambiguity, and verification policy; otherwise it records `not_launched` and uses the directive's `pause_for_review` or `block` action. A pending account, project, or side-effect gate is `approval_required`, not a prompt-based fallback. If the creation request rejects a mapped pair, record `rejected` and the same control gap; do not assume a running child can repair it after launch.

Before applying this mapping, normalize fresh runtime evidence through `../runtime-capability-probe.md`; stale, missing, or unknown evidence cannot be reported as mapped enforcement. AO-016 supplies the focused repeatable source smoke check in `../codex-launch-verification.md`; it verifies the parent request carries mapped metadata and documents an opt-in, low-side-effect live-dispatch observation. The adapter only consumes a directive, applies the current mapping before creation, and records the truthful launch outcome.

## GUI, App-Server, SDK, And Fork Launch Boundaries

Codex has several parent or control-plane surfaces that can create or branch sessions. They all use the same AO boundary: apply model and thinking controls before the child run begins, then record the returned identifier state truthfully.

| Surface | Runtime-owned launch behavior | Identifier behavior |
| --- | --- | --- |
| Codex app task creation | The active app schema exposes `create_thread` for separate tasks with optional `model` and `thinking` overrides. Repository work should use a project target and default to a worktree for Git projects unless the user explicitly requested local execution. Omit `startingState` to start from the saved project's default branch. | A ready task returns `threadId` and `hostId`; a worktree setup may return `clientThreadId`. A queued client handle is not a ready child and must not be used where a `threadId` is required. |
| Codex app follow-up | The active app schema exposes `send_message_to_thread` with optional `model` and `thinking` overrides for Codex threads. Use this only for an existing ready `threadId`. | No new child identifier is created; the parent must correlate the follow-up with the existing thread and verify effect timing before treating a control as active. |
| Codex app fork | The active app schema exposes `fork_thread`; same-directory forks return a child `threadId`, while worktree forks may return a queued `clientThreadId`. Forks copy completed history only. | Record `threadId` as ready or `clientThreadId` as queued. Do not send follow-up work to a queued handle. |
| App-server thread start/resume/fork | Official app-server docs describe `thread/start`, `thread/resume`, and `thread/fork`, including `thread.sessionId` as the live session tree root and `forkedFromId` on forked threads. Resuming with a different model emits a warning and applies a one-time model-switch instruction on the next turn. | Use returned `thread.id`, `thread.sessionId`, and `forkedFromId` for correlation. Thread status and session identity do not by themselves verify active model or effort. |
| Codex SDK | Official TypeScript docs show `startThread()` and `resumeThread(threadId)`. Official Python docs expose `thread_start(model=..., config={model_reasoning_effort: ...})`, plus lifecycle examples for resume and fork. | Treat the SDK-returned thread id as parent-visible only after the SDK call succeeds. Runtime controls are enforced only when supplied before the run or verified by the SDK/runtime for the next turn. |
| GUI model picker and slash commands | Official docs expose `/model` and `/reasoning` for the current chat, and model picker behavior in Codex app or IDE composer. These are user-visible controls, not shared-policy fields. | If a human must choose a model or effort in the GUI, return `user_action_required` until the action is confirmed and current-session observation or user confirmation is fresh. |

Forking or resuming a task is not a substitute for launch controls. If a fork or resume path cannot set or verify the requested abstract model tier or reasoning effort before the relevant turn, use AO-032 reconciliation: relaunch when a parent can create a new task with known adequate controls, ask the user when the GUI can establish the setting, or pause/block when unknown weaker controls are inadequate.

## AO-035 Parallel GUI And Manual Handoff Projection

Use `../parallel-gui-manual-handoff.md` when Codex is one surface in a cross-runtime parallel launch plan. This runtime-owned mapping projects Codex-specific surfaces into the portable result shape as follows:

| Codex surface | Programmatic dispatch | Manual dispatch | Parent-visible child identifier | Progress observation | Cancellation | Result collection |
| --- | --- | --- | --- | --- | --- | --- |
| Codex app task creation | Supported when the parent can call the task-creation control with mapped model and thinking metadata before creation. | Required when the user must choose project, worktree, model, thinking, or approval controls in the app before launch. | Returned as ready for `threadId` and queued for `clientThreadId`; a queued handle is not valid for follow-up. | Supported after a ready `threadId`; queued handles require materialization first. | Supported only when the app control plane exposes stop or archive behavior for the ready task; otherwise manual or unknown. | Supported when the parent can read the ready task's output by `threadId`; otherwise manual. |
| Codex subagent workflow | Supported for in-process parallel child work only when the runtime can spawn the subagent and apply or inherit adequate controls. | Not normally required unless a user must choose model/thinking or approve the spawn. | Correlatable only when the client exposes agent threads or source-kind filters; otherwise unknown. | Supported only when the client exposes child progress; otherwise the parent sees the merged result. | Unknown unless a per-child stop control exists. | Supported when the parent receives a distinct subagent result; otherwise treat it as inline review or merged guidance. |
| Codex forked task | Supported when the parent can fork a ready task and, if needed, send mapped controls before the relevant follow-up turn. | Required when a human must choose GUI fork controls or approve isolation. | Returned as ready for same-directory forks and queued for worktree forks. | Supported only after a ready child id is available. | Supported only when the control plane exposes cancellation for the forked child. | Supported when the forked child output is readable by id. |
| Codex SDK or app-server thread creation | Supported when the caller supplies model and effort-equivalent configuration before the run begins. | Manual only when the human must operate the host or confirm controls outside the caller. | Returned after successful thread creation; session identity may be correlatable but does not prove controls. | Supported when thread status/read APIs are available; otherwise unknown. | Supported only when the caller exposes a stop action for the child. | Supported when the caller can read the thread or run output. |
| GUI model picker or composer handoff | Not programmatic from shared policy. | Required when the human must select controls before launch or correction. | Pending user action until the human creates or confirms the child. | Manual unless a ready child id is later reported. | Manual unless the created child exposes control-plane cancellation. | Manual unless the created child becomes readable to the parent. |

Codex should return `manually_required` when the parent can only prepare instructions for a human to choose GUI controls or create the task. It should return `started_with_unknown_controls` when a child exists but the parent cannot verify whether model or thinking controls were accepted, and that uncertainty was explicitly allowed by the fallback policy. It should return `not_launched` when required controls are unavailable and the task's risk does not permit recommendation-only launch.

## AO-024 Parallel Context Scan Projection

Use `../parallel-context-scan-launch.md` before creating more than one scan child. The parent may use task creation or a supported in-process read-only child surface only for scopes labeled `independent_read_only`, with a bounded manifest, expected output shape, and `may_write: false`. Evaluate `../launch-approval-gates.md` separately for each child and do not create it unless its normalized gate permits creation.

When parallel dispatch is supported, collect each ready child result by its returned identifier; materialize a queued child before collection. If parallel dispatch is unavailable, run the same focused scans sequentially only when the loss is latency alone. The parent reconciles all collected results before editing, concluding, merging, or taking a dependent action. Concrete task creation, result-reading, and child identifiers remain in this mapping; they do not grant scan children write authority.

## AO-025 Implementation-Plus-Review Projection

Use `../implementation-plus-review-launch.md` for `implementation_plus_review`. When a fresh runtime probe establishes that this parent can create, observe, and collect two distinct child tasks with adequate controls, create the implementer first after its own `../launch-approval-gates.md` decision permits it. Reconcile the implementation result into bounded changed surfaces, verification evidence, known gaps, and review questions before creating the separate reviewer. Give the reviewer its own abstract review profile and `../child-prompt-compiler.md` output; the reviewer is read-only and cannot commit, merge, push, approve, or alter the implementation.

Evaluate the reviewer approval gate independently; the implementer gate does not authorize reviewer creation, a broader review scope, or relaunch. Collect and reconcile the reviewer result before any commit, merge, push, or other required dependent side effect. If distinct reviewer dispatch, collection, or adequate controls are unavailable, record the explicit `inline_second_pass` fallback and perform a separate review pass only when it is adequate. When true independence is materially required, leave those side effects blocked and pause for review rather than treating inline work as independent.

## AO-026 Human-Gate Projection

Use `../human-gate-launch.md` for `human_gate`. Before this mapping creates a task, queues setup, or prepares a manual dispatch, the parent uses the existing normalized `../launch-approval-gates.md` result to prepare the bounded action, explicit side-effect category, approval scope, and safe fallback. Pending, denied, unavailable, or out-of-scope approval leaves the task `not_launched` or `manually_required`; a prompt, prepared task, or child identifier is not approval. Concrete approval controls and task identifiers remain runtime-owned.

## Child Prompt Additions

Compile the child prompt with `../child-prompt-compiler.md`; this mapping does not fork the prompt structure. The compiled prompt carries the abstract `execution_profile`, routed context boundary, verification requirements, escalation boundaries, durable context expectations, and the launch-control disclosure. The concrete Codex `model` and `thinking` values are sent through task-creation metadata when available, not embedded in that prompt. When this mapping records a control as `recommendation_only` or `unavailable`, the compiler adds the fallback disclosure for it.

## AO-014 Fixture Projections

Use `../launch-directive-fixtures.md` as the abstract source; this section supplies the concrete Codex values and result statuses that the parent launcher must apply before task creation.

| Fixture | `model_tier` control | `reasoning_effort` control | Other launch-control outcome | Expected result |
| --- | --- | --- | --- | --- |
| `codex-small-task-creation` | `small` -> `gpt-5.4-mini` (`mapped`) | `low` -> `low` (`mapped`) | `delegation: none` is `mapped` | Create the child task with both values in launch metadata. |
| `strong-inline-review-fallback` | `strong` -> `gpt-5.5` (`mapped`) | `high` -> `high` (`mapped`) | `implementation_plus_review` is `recommendation_only` unless a separate task-launch path exists | Create the bounded child task; require its inline review and review pause. |
| `frontier-approval-or-unavailable` | `frontier` -> `gpt-5.6-sol` (`approval_required` when account, project, or side-effect approval is pending; otherwise `mapped`) | `high` -> `high` (`mapped`) | `human_gate` is `approval_required` | Do not create a child before approval. If the model is absent, mark it `unavailable` and block rather than silently weakening the launch. |

When a host rejects either concrete launch value, return the original abstract request with that control marked `unavailable` (or `recommendation_only` only when the current runtime is demonstrably adequate for the fixture's risk). The child prompt remains abstract and must report the launch-control gap.
