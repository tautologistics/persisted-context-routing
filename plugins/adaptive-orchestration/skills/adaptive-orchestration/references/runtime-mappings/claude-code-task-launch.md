# Claude Code Task Launch Mapping

This runtime-owned mapping adapts a launch directive into Claude Code task or session creation controls. Concrete Claude Code model aliases, effort flags, and task-chip controls are intentionally confined to this file.

Refresh this mapping against current Claude Code documentation and the user's installed version before using it, because model aliases, effort levels, and UI task controls can change.

## Runtime Scope

Claude Code launch surfaces can expose model and effort selection before a child session starts. Current documentation describes:

- model aliases such as `haiku`, `sonnet`, and `opus`;
- `--model` for CLI/session or agents-view defaults;
- `--effort` and `/effort` for reasoning effort;
- agents-view defaults that accept `--model` and `--effort`;
- a model picker that can expose effort choices for supported models.

If a UI task chip exposes equivalent controls, the adapter should set the task chip's model and effort before dispatching the child task. If only CLI controls are available, the adapter should launch through those controls instead.

## Launch Control Mapping

Portable default mapping:

| Abstract field | Abstract value | Claude Code launch value | Launch status | Notes |
| --- | --- | --- | --- | --- |
| `model_tier` | `small` | `haiku` | `mapped` | Fast/simple task alias. |
| `model_tier` | `standard` | `sonnet` | `mapped` | Balanced default alias. |
| `model_tier` | `strong` | `opus` | `mapped` | High-capability alias for complex work. |
| `model_tier` | `frontier` | highest available `opus`-class selection | `mapped` or `approval_required` | Use the strongest available model only when account access and user/project policy allow it. |
| `reasoning_effort` | `low` | `low` | `mapped` | Use for direct, low-risk work. |
| `reasoning_effort` | `medium` | `medium` | `mapped` | Balanced effort. |
| `reasoning_effort` | `high` | `high` | `mapped` | Deep reasoning. |

Some Claude Code versions expose additional effort values such as `xhigh` or `max` for specific models. A mapping may use them only as runtime-owned refinements when the selected model supports them and the profile's consequence, ambiguity, repeated failure, or explicit user instruction justifies exceeding the shared `high` abstraction.

## Creation Policy

When adaptive orchestration controls a Claude Code task launch, set model and effort before the child task/session starts. For example, a CLI or agents-view launcher should pass the mapped model and effort through the runtime's launch controls; a UI task-chip adapter should set the equivalent model picker and effort controls before dispatch.

If the desired task-chip, model, or effort control is unavailable:

- keep the abstract `execution_profile` unchanged;
- record the launch control as `recommendation_only` or `unavailable`;
- include the abstract tier and effort in the child prompt;
- launch only when the fallback remains adequate for the task's consequence, ambiguity, and verification policy;
- otherwise pause for review, ask for approval, or block.

## Child Prompt Additions

The child prompt should carry the abstract profile, routed context boundary, verification requirements, escalation boundaries, and durable context expectations. Concrete Claude Code model aliases and effort values should be applied through task-chip or CLI launch controls whenever available.

## AO-014 Fixture Projections

Use `../launch-directive-fixtures.md` as the abstract source; this section supplies the concrete Claude Code controls for either a CLI/session launch or a task-chip launch before dispatch.

| Fixture | `model_tier` control | `reasoning_effort` control | Other launch-control outcome | Expected result |
| --- | --- | --- | --- | --- |
| `claude-code-standard-task-or-session` | `standard` -> `sonnet` (`mapped`) | `medium` -> `medium` (`mapped`) | `delegation: none` is `mapped` | Create the child task/session with the selected model and effort controls. |
| `strong-inline-review-fallback` | `strong` -> `opus` (`mapped`) | `high` -> `high` (`mapped`) | `implementation_plus_review` is `recommendation_only` unless a separate task/session launch path exists | Create the bounded child task/session; require its inline review and review pause. |
| `frontier-approval-or-unavailable` | strongest available `opus`-class selection (`approval_required` while account, policy, or side-effect approval is pending) | `high` -> `high` (`mapped`) | `human_gate` is `approval_required` | Do not dispatch before approval. If the task-chip or CLI has no adequate model control, mark it `unavailable` and block rather than silently weakening the launch. |

If a task chip lacks model or effort fields but the CLI/session path exposes them, use the CLI/session path and record that the task-chip control was unavailable. If neither path can apply the needed control, retain the abstract request in the child prompt and classify the result as `recommendation_only` only when its fallback is adequate; otherwise do not launch.
