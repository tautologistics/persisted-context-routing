# Claude Code Task Launch Mapping

This runtime-owned mapping adapts a launch directive into Claude Code task or session creation controls. Concrete Claude Code model aliases, effort flags, and task-chip controls are intentionally confined to this file.

Refresh this mapping against current Claude Code documentation and the user's installed version before using it, because model aliases, effort levels, and UI task controls can change. This mapping was refreshed on 2026-08-29 against the Claude Code CLI reference, model configuration, agent-view documentation, and desktop task-chip documentation. The documented CLI exposes `--model` for a session and `--effort` for a single session; `claude agents` exposes `--model` and `--effort` as dispatch defaults for sessions launched from agent view; agent view also documents `/model <name>` in the dispatch input for subsequent sessions. Desktop documentation says a task chip starts a new session with its own worktree, but it does not document per-chip model or effort fields. The local `claude` executable was not available during this refresh, so a launcher must still check its target installation before dispatch.

## Runtime Scope

Claude Code launch surfaces can expose model and effort selection before a child session starts. Current documentation describes:

- model aliases such as `haiku`, `sonnet`, and `opus`;
- `--model` for CLI/session starts and agent-view dispatch defaults;
- `--effort` for CLI/session starts and agent-view dispatch defaults;
- `/model <name>` in the agent-view dispatch input for subsequent sessions;
- `/effort`, the effort slider in `/model`, and the top-level `--effort` flag for reasoning effort;
- a model picker that can expose effort choices for supported models;
- desktop task chips that start a new session with its own worktree, with no documented per-chip model or effort selector.

If a UI task chip exposes equivalent controls in a specific installed runtime, the adapter should set the task chip's model and effort before dispatching the child task and record that the controls were runtime-observed rather than documentation-confirmed. If only CLI or agent-view controls are documented, the adapter should launch through those controls instead.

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

When adaptive orchestration controls a Claude Code task launch, set model and effort before the child task/session starts. For example, a CLI or agents-view launcher should pass the mapped model and effort through the runtime's launch controls; a UI task-chip adapter should set equivalent model picker and effort controls before dispatch only when those controls are documented or directly observed in the target runtime.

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

Before applying this mapping, normalize fresh runtime evidence through `../runtime-capability-probe.md`; stale, missing, or unknown evidence cannot be reported as mapped enforcement. Use `../claude-code-launch-verification.md` for the focused no-dispatch source check. Schemas, prompt compilation, audit storage, and end-to-end dispatch remain separate backlog work.

## Parent-Side Agent View And Task-Chip Control Path

AO-018 defines the smallest UI-oriented control path that complements the AO-017 CLI adapter. It does not add a capability probe, schema, prompt compiler, audit store, approval gate, delegation launcher, drift check, or end-to-end dispatch scenario.

### Documented Agent-View Dispatch Path

Use this path when the parent can open or drive Claude Code agent view before dispatching the child session. Agent view is the documented UI surface for launching multiple background sessions and applying launch defaults before those sessions start.

Before dispatch, the parent must:

1. Confirm that `effective_launch.may_launch` is `true`.
2. Resolve the abstract `model_tier` and `reasoning_effort` through the launch-control table above.
3. Confirm that the target Claude Code installation supports agent-view dispatch defaults, including `--model` and `--effort`.
4. Open agent view with the mapped dispatch defaults and any required non-orchestration flags selected by the parent, such as working directory or settings inputs.
5. Verify the active defaults shown by the runtime before submitting the child prompt from the dispatch input.
6. Submit the abstract `child_task_prompt` through the dispatch input. Do not embed concrete model aliases or effort values in that prompt.

Mapped agent-view launch:

```sh
claude agents \
  --model "$mapped_model" \
  --effort "$mapped_effort"
```

Then submit:

```text
<child_task_prompt>
```

For a sequence of different model tiers in the same agent-view run, the parent may set the model dispatch default from the dispatch input before the next child prompt:

```text
/model <mapped_model>
<child_task_prompt>
```

Use this only for the documented model dispatch default. This mapping does not claim a documented `/effort` dispatch-input command for agent view; effort should be set with the `claude agents --effort` dispatch default or with another runtime-observed pre-dispatch control that the launcher records explicitly.

### Desktop Task-Chip Path

Current desktop documentation says Claude Code can offer out-of-scope work as a task chip in chat and that clicking the chip starts a new session with its own worktree. It does not document model or effort selectors on the task chip itself.

For adaptive orchestration, classify the desktop task-chip path as:

| Control | Status | Behavior |
| --- | --- | --- |
| Task chip creates new session | `mapped` when available | Use the chip only as the pre-dispatch session creation affordance. |
| Task-chip model selection | `unavailable` unless runtime-observed | Do not infer a model field from the chip. Use agent-view or CLI launch controls when model enforcement is required. |
| Task-chip effort selection | `unavailable` unless runtime-observed | Do not infer an effort field from the chip. Use agent-view or CLI launch controls when effort enforcement is required. |

If a future Claude Code desktop version exposes task-chip model or effort controls, a runtime-owned adapter may mark them `mapped` only after it records the observed control labels and verifies that the selected values apply before the chip creates the child session. Until then, the safe AO-018 behavior is to treat task chips as session-creation UI only and use the documented agent-view or CLI path for enforced model and effort selection.

### UI Result Record

The parent records a compact runtime-owned result after every agent-view or task-chip launch decision:

```yaml
runtime_target: claude_code_agent_view_or_task_chip
requested:
  model_tier: <abstract requested tier>
  reasoning_effort: <abstract requested effort>
mapped_controls:
  ui_surface: agent_view | desktop_task_chip
  model: <concrete mapped alias or omitted>
  effort: <concrete mapped value or omitted>
control_status:
  session_creation: mapped | recommendation_only | approval_required | unavailable
  model_tier: mapped | recommendation_only | approval_required | unavailable
  reasoning_effort: mapped | recommendation_only | approval_required | unavailable
fallback_status: none | recommendation_only | unavailable | approval_required
launch_result:
  child_session_id: <runtime-emitted identifier or row/session name when available>
  state: started | completed | not_launched | rejected
next_required_action: none | ask_user | request_approval | pause_for_review | block
evidence:
  documented_controls:
    - <documentation-backed controls used before dispatch>
  runtime_observed_controls:
    - <operator-observed task-chip controls, or empty>
```

For agent view, `model_tier` and `reasoning_effort` are `mapped` only when the launcher sets both dispatch defaults before submitting the child prompt and the runtime does not reject or clamp them in a way that makes the fallback inadequate. For a desktop task chip with no documented model or effort controls, mark session creation `mapped` and mark model or effort controls `unavailable`; route through the agent-view or CLI path if the task risk requires enforced controls. Recommendation-only prompt guidance is acceptable only when the available runtime remains adequate for the task's consequence, ambiguity, and verification policy.

## Child Prompt Additions

The child prompt should carry the abstract profile, routed context boundary, verification requirements, escalation boundaries, and durable context expectations. Concrete Claude Code model aliases and effort values should be applied through task-chip or CLI launch controls whenever available.

## AO-014 Fixture Projections

Use `../launch-directive-fixtures.md` as the abstract source; this section supplies the concrete Claude Code controls for either a CLI/session launch or a task-chip launch before dispatch.

| Fixture | `model_tier` control | `reasoning_effort` control | Other launch-control outcome | Expected result |
| --- | --- | --- | --- | --- |
| `claude-code-standard-task-or-session` | `standard` -> `sonnet` (`mapped`) | `medium` -> `medium` (`mapped`) | `delegation: none` is `mapped` | Create the child task/session with the selected model and effort controls. |
| `strong-inline-review-fallback` | `strong` -> `opus` (`mapped`) | `high` -> `high` (`mapped`) | `implementation_plus_review` is `recommendation_only` unless a separate task/session launch path exists | Create the bounded child task/session; require its inline review and review pause. |
| `frontier-approval-or-unavailable` | strongest available `opus`-class selection (`approval_required` while account, policy, or side-effect approval is pending) | `high` -> `high` (`mapped`) | `human_gate` is `approval_required` | Do not dispatch before approval. If the task-chip or CLI has no adequate model control, mark it `unavailable` and block rather than silently weakening the launch. |

If a task chip lacks documented or runtime-observed model or effort fields but the CLI/session or agent-view path exposes them, use the CLI/session or agent-view path and record that the task-chip control was unavailable. If no path can apply the needed control, retain the abstract request in the child prompt and classify the result as `recommendation_only` only when its fallback is adequate; otherwise do not launch.
