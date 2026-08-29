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
