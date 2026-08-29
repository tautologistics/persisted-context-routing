# Claude Code Task Launch Mapping

This runtime-owned mapping adapts a launch directive into Claude Code task or session creation controls. Concrete Claude Code model aliases, effort flags, and task-chip controls are intentionally confined to this file.

Refresh this mapping against current Claude Code documentation and the user's installed version before using it, because model aliases, effort levels, and UI task controls can change. This mapping was refreshed on 2026-08-29 against the Claude Code CLI reference, model configuration, and headless-mode documentation. The documented CLI exposes `--model` for a session and `--effort` for a single session; `-p` runs non-interactively and accepts CLI options. The local `claude` executable was not available during this refresh, so a launcher must still check its target installation before dispatch.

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

## Parent-Side CLI Launch Adapter

This is the executable parent-side adapter surface for a launcher that has already produced a valid abstract `launch_directive`. It is intentionally located in this Claude Code-owned mapping because it names the Claude Code command-line controls. It does not claim that an already-running child can change its launch model or effort.

### Inputs And Preconditions

The parent supplies:

- the `launch_directive` from `references/launch-contract.md`;
- a working directory or repository target selected by the parent; and
- an optional session name.

Before dispatch, the parent must:

1. Confirm that `effective_launch.may_launch` is `true`.
2. Confirm that the requested tier and effort have entries in the table above and that both controls have status `mapped`.
3. Confirm that the installed Claude Code CLI exposes `--model` and `--effort`, and that the selected model supports the requested effort. If the CLI rejects the effort, it must report the effective fallback rather than infer that the request succeeded.
4. Confirm that `child_task_prompt` contains the portable sections required by `references/launch-directive-fixtures.md`: Objective, Scope, Routed context boundary, Selected execution profile, Verification, Escalation, and Durable persistence.
5. Keep concrete launch values out of that prompt. They are command-line launch metadata, not child instructions.

### Mapped CLI Invocation

After the checks pass, the parent launches the child session with both mapped controls in the same command. For a non-interactive child task, use print mode:

```sh
claude \
  --model "$mapped_model" \
  --effort "$mapped_effort" \
  --name "$session_name" \
  --print "$child_task_prompt"
```

`--name` is optional. An interactive session uses the same `--model` and `--effort` controls without `--print`; the parent supplies the abstract child prompt through the normal session input. The launcher records the session name or runtime-emitted session identifier when the runtime makes one available. It does not treat a command that only prints a response as proof of a separately managed background task.

The current mapping applies `small -> haiku`, `standard -> sonnet`, and `strong -> opus`; `frontier` resolves to the highest available `opus`-class selection after its required account, policy, and side-effect approvals. It applies the shared `low`, `medium`, and `high` effort values directly. Newer runtime-only levels such as `xhigh` and `max` remain refinements, never replacements for the shared `high` value.

### Fallback And Result Record

The parent records a compact runtime-owned result after every launch decision:

```yaml
runtime_target: claude_code_cli_session
requested:
  model_tier: <abstract requested tier>
  reasoning_effort: <abstract requested effort>
mapped_controls:
  model: <concrete mapped alias or omitted>
  effort: <concrete mapped value or omitted>
control_status:
  model_tier: mapped | recommendation_only | approval_required | unavailable
  reasoning_effort: mapped | recommendation_only | approval_required | unavailable
fallback_status: none | recommendation_only | unavailable | approval_required
launch_result:
  child_session_id: <runtime-emitted identifier or optional session name when available>
  state: started | completed | not_launched | rejected
next_required_action: none | ask_user | request_approval | pause_for_review | block
```

If the parent capability check shows that either requested control is unavailable, or if the CLI rejects a mapped model/effort pair, it preserves the abstract profile and records that control as `unavailable` or `rejected`. It may downgrade to `recommendation_only` only when the current parent-selected runtime is demonstrably adequate for the task's consequence, ambiguity, and verification policy; otherwise it records `not_launched` and uses the directive's `pause_for_review` or `block` action. A pending account, project, or side-effect gate is `approval_required`, not a prompt-based fallback. Recommendation-only prompt guidance is never presented as a mapped launch control.

Use `../claude-code-launch-verification.md` for the focused no-dispatch source check. Capability discovery, task-chip controls, schemas, prompt compilation, audit storage, and end-to-end dispatch remain separate backlog work.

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
