# Codex Task Launch Mapping

This runtime-owned mapping adapts a launch directive into Codex task creation controls. Concrete Codex model names, thinking values, and task creation fields are intentionally confined to this file.

Refresh this mapping against the current Codex host before using it, because available models and supported reasoning efforts can change by host and account.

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
2. Confirm that the requested tier and effort have entries in the table above and that both controls have status `mapped`.
3. Confirm that `child_task_prompt` contains the portable sections required by `references/launch-directive-fixtures.md`: Objective, Scope, Routed context boundary, Selected execution profile, Verification, Escalation, and Durable persistence.
4. Keep concrete launch values out of that prompt. They are task-creation metadata, not child instructions.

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
  state: created | queued | not_launched | rejected
next_required_action: none | ask_user | request_approval | pause_for_review | block
```

If the parent capability check shows that either member of the requested model/thinking pair is unavailable, it keeps the abstract profile unchanged and marks that control `unavailable`. It may downgrade only to `recommendation_only` when the current parent-selected runtime is demonstrably adequate for the task's consequence, ambiguity, and verification policy; otherwise it records `not_launched` and uses the directive's `pause_for_review` or `block` action. A pending account, project, or side-effect gate is `approval_required`, not a prompt-based fallback. If the creation request rejects a mapped pair, record `rejected` and the same control gap; do not assume a running child can repair it after launch.

Before applying this mapping, normalize fresh runtime evidence through `../runtime-capability-probe.md`; stale, missing, or unknown evidence cannot be reported as mapped enforcement. AO-016 supplies the focused repeatable source smoke check in `../codex-launch-verification.md`; it verifies the parent request carries mapped metadata and documents an opt-in, low-side-effect live-dispatch observation. The adapter only consumes a directive, applies the current mapping before creation, and records the truthful launch outcome.

## Child Prompt Additions

The child prompt should include the abstract `execution_profile`, routed context boundary, verification requirements, escalation boundaries, and durable context expectations. The concrete Codex `model` and `thinking` values should be sent through launch metadata when available, not embedded as shared policy.

## AO-014 Fixture Projections

Use `../launch-directive-fixtures.md` as the abstract source; this section supplies the concrete Codex values and result statuses that the parent launcher must apply before task creation.

| Fixture | `model_tier` control | `reasoning_effort` control | Other launch-control outcome | Expected result |
| --- | --- | --- | --- | --- |
| `codex-small-task-creation` | `small` -> `gpt-5.4-mini` (`mapped`) | `low` -> `low` (`mapped`) | `delegation: none` is `mapped` | Create the child task with both values in launch metadata. |
| `strong-inline-review-fallback` | `strong` -> `gpt-5.5` (`mapped`) | `high` -> `high` (`mapped`) | `implementation_plus_review` is `recommendation_only` unless a separate task-launch path exists | Create the bounded child task; require its inline review and review pause. |
| `frontier-approval-or-unavailable` | `frontier` -> `gpt-5.6-sol` (`approval_required` when account, project, or side-effect approval is pending; otherwise `mapped`) | `high` -> `high` (`mapped`) | `human_gate` is `approval_required` | Do not create a child before approval. If the model is absent, mark it `unavailable` and block rather than silently weakening the launch. |

When a host rejects either concrete launch value, return the original abstract request with that control marked `unavailable` (or `recommendation_only` only when the current runtime is demonstrably adequate for the fixture's risk). The child prompt remains abstract and must report the launch-control gap.
