# Claude Code Task Launch Mapping

This runtime-owned mapping adapts a launch directive into Claude Code task or session creation controls. Concrete Claude Code model aliases, effort flags, and task-chip controls are intentionally confined to this file.

Refresh this mapping against current Claude Code documentation and the user's installed version before using it, because model aliases, effort levels, skill frontmatter, subagent schemas, hook fields, and UI task controls can change. This mapping was refreshed on 2026-08-30 against the Claude Code CLI reference, model configuration, interactive mode, skills, subagents, hooks, status line, monitoring, permissions, Agent SDK tool schema, agent-view documentation, and desktop task-chip documentation. The documented CLI exposes `--model` for a session and `--effort` for a single session; `claude agents` exposes `--model` and `--effort` as dispatch defaults for sessions launched from agent view; agent view also documents `/model <name>` in the dispatch input for subsequent sessions. Desktop documentation says a task chip starts a new session with its own worktree, but it does not document per-chip model or effort fields. A local Claude Code 2.1.236 check on 2026-08-30 confirmed `--model`, `--effort`, `--agent`, `--bg`/`--background`, `--worktree`, `--fork-session`, and `claude agents --model/--effort/--agent` help output without dispatching a session; that local help listed `low`, `medium`, `high`, `xhigh`, and `max` effort values, so launchers must still check the target installation before using newer documented values.

## Runtime Mapping Schema Conformance

This mapping conforms to `../runtime-mapping-schema.md`. A launcher must pass this block through `scripts/verify-runtime-mapping-schema.mjs` before using the mapping as a launch-control source.

```yaml
# runtime-mapping-conformance
runtime_mapping_schema_version: 1
refresh_metadata:
  last_refreshed: 2026-08-30
  sources:
    - Claude Code CLI reference, model configuration, interactive mode, skills, subagents, hooks, status line, monitoring, and permissions documentation
    - Agent SDK tool schema, agent-view documentation, and desktop task-chip documentation
    - Local Claude Code 2.1.236 help-output check for launch and effort flags
  drift_review: Model aliases, effort levels, skill and subagent schemas, hook fields, and UI task controls change between versions; re-verify against the installed version before a version-sensitive launch.
model_tier_coverage: [small, standard, strong, frontier]
reasoning_effort_coverage: [low, medium, high]
fallback_rules: Defined in "Creation Policy", "Current-Session Observation And In-Session Correction", and "Fallback And Result Record"; the abstract execution_profile is preserved, pending gates are approval_required, rejected pairs are recorded as rejected, and missing required mappings fail validation before launch.
host_account_overrides: supported
```

## Mapping Refresh Procedure

Before a version-sensitive or high-risk launch, re-check the installed CLI and
the Claude Code-owned documentation sources named in `refresh_metadata` for
model aliases, supported effort values, launch and agent-view controls, skill
and subagent schema changes, and desktop task-chip control availability. Update
this mapping's runtime-owned source references, date, and drift review only
after those checks. Run `../mapping-drift-checks.md` after the existing schema
check; stale, missing, or unknown freshness is never mapped enforcement, and
high-risk work pauses or blocks under the shared fallback contract.

## Runtime Scope

Claude Code launch surfaces can expose model and effort selection before a child session starts. Current documentation describes:

- model aliases such as `haiku`, `sonnet`, `opus`, and `fable`;
- `--model` for CLI/session starts and agent-view dispatch defaults;
- `--effort` for CLI/session starts and agent-view dispatch defaults;
- `/model <name>` in the agent-view dispatch input for subsequent sessions;
- `/effort`, the effort slider in `/model`, and the top-level `--effort` flag for reasoning effort;
- a model picker that can expose effort choices for supported models;
- skill frontmatter `model` and `effort` fields that apply while the skill is active;
- skill `context: fork`, `agent`, and `background` fields that turn a skill invocation into a forked subagent launch;
- subagent frontmatter `model` and `effort` fields;
- Agent tool input `model`, background, and isolation fields, with the previous Task name retained as an alias in SDK-visible schemas;
- status-line and subagent-status-line JSON fields that can expose current or child model and effort values;
- hooks that can observe or gate model switches, plus Bash environment fields that can persist session environment but do not themselves prove model or effort;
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

Some Claude Code versions expose additional effort values such as `xhigh`, `max`, or `ultracode` for specific models or session modes. A mapping may use them only as runtime-owned refinements when the selected model supports them and the profile's consequence, ambiguity, repeated failure, or explicit user instruction justifies exceeding the shared `high` abstraction.

## Creation Policy

When adaptive orchestration controls a Claude Code task launch, set model and effort before the child task/session starts. For example, a CLI or agents-view launcher should pass the mapped model and effort through the runtime's launch controls; a UI task-chip adapter should set equivalent model picker and effort controls before dispatch only when those controls are documented or directly observed in the target runtime.

If the desired task-chip, model, or effort control is unavailable:

- keep the abstract `execution_profile` unchanged;
- record the launch control as `recommendation_only` or `unavailable`;
- include the abstract tier and effort in the child prompt;
- launch only when the fallback remains adequate for the task's consequence, ambiguity, and verification policy;
- otherwise pause for review, ask for approval, or block.

## Skill, Forked-Skill, And Subagent Controls

AO-033 extends this Claude Code-owned mapping beyond top-level session launch. These controls must still feed only normalized facts into `../runtime-capability-probe.md`, `../control-reconciliation.md`, and `../runtime-adapter-contract.md`; do not copy the concrete fields in this section into shared policy.

### Skill Frontmatter Controls

Claude Code-only skill frontmatter may set:

| Frontmatter field | Runtime-owned behavior | AO normalized fact |
| --- | --- | --- |
| `model` | Selects the model while the skill is active. Without `context: fork`, the override applies for the rest of the current turn and the session model resumes on the next prompt. `inherit` keeps the active model. If the value is excluded by the target account or organization, Claude Code keeps the current model. | `in_session_controls.model_tier.status: supported` for the current turn only when the runtime accepts the value; otherwise `unavailable` or `approval_required` according to the rejection. |
| `effort` | Selects the effort level while the skill is active. It overrides the session effort for the active skill turn and defaults to inheriting the session value. Available levels depend on the selected model. | `in_session_controls.reasoning_effort.status: supported` with `effect_timing: current_turn` when accepted; if the model clamps or rejects the value, record the effective fallback rather than the requested value. |
| `context: fork` | Runs the skill in a forked subagent context instead of the main conversation context. The fork inherits the parent conversation rather than starting from an empty subagent context. | `subagent_controls.forked_skill_or_session.status: supported` when the target version supports forked skill execution. |
| `agent` | Selects which subagent type runs the forked skill when `context: fork` is set. | Treat as child-launch routing metadata, not a shared profile field. |
| `background` | Applies only with `context: fork`. The default background behavior is asynchronous; `false` waits for the forked subagent result in the invoking turn when the target version supports it. | `child_identifiers.forked_skill_or_session` is `returned`, `correlatable`, or `not_returned` based on observed output from that invocation, not from the frontmatter alone. |

For `context: fork`, the skill `model` value sets the forked subagent's model rather than changing the main session model. Treat the skill `effort` value as a forked-skill effort request only when the target runtime documents or observes that the child run receives it; otherwise record `reasoning_effort` for the child as `unknown` and use the fallback rules from AO-019 and AO-032. Do not infer child effort from the parent session effort.

Skill `model` and `effort` are turn-scoped controls. They are valid direct enforcement for the active skill invocation only after the runtime accepts them, and they are not a durable session-default change unless the operator also uses a documented persistent setting outside the skill.

### Subagent Definition Controls

Claude Code subagent definitions may set model, effort, tools, permissions, MCP servers, hooks, foreground/background preference, memory, and related execution metadata. For adaptive orchestration:

| Subagent surface | Runtime-owned behavior | AO normalized fact |
| --- | --- | --- |
| Subagent frontmatter `model` | Selects the model for that subagent run, unless an invocation override, environment override, model allowlist, or host setting takes precedence. | `subagent_controls.child_task.status: supported` for model tier when accepted; `current_session_observation.active_model` for the parent is unchanged. |
| Subagent frontmatter `effort` | Selects configured effort for the subagent when supported by the target version and model. Subagent status-line input can report the configured effort for visible child rows, but the docs warn this may differ from the effort actually applied when the model does not support the configured value. | Record effort support only when documentation or observed schema exposes it. Use `observation: observable` only for the configured child value unless a request telemetry path verifies the applied value. |
| `--agent` or `agent` setting | Starts the main session using a subagent's system prompt, tool restrictions, and model. The choice persists on resume when the agent still exists. | Treat as a session launch control, not a child subagent launch. |
| Subagent hooks | Run for that subagent lifecycle and tool calls when the folder trust rules allow them. | Useful for enforcement or audit around child behavior, but not proof of model or effort unless the hook input includes the needed fields. |

Claude Code also exposes `CLAUDE_CODE_SUBAGENT_MODEL`, which forces the model used by subagents, agent teams, and workflow agents and overrides the per-invocation `model` parameter and subagent definition `model` frontmatter. Set to `inherit` to return to ordinary resolution. A runtime probe must record this as a concrete Claude Code override and normalize the result as the effective child model source; shared policy should see only whether the requested abstract tier was supported, unavailable, approval-required, or unknown.

### Agent Or Task Tool Controls

The SDK-visible built-in tool schema names `Agent`; the previous `Task` name is still accepted as an alias and can appear in backward-compatible tool lists. The input schema currently documents these AO-relevant fields:

| Tool input field | Runtime-owned behavior | AO normalized fact |
| --- | --- | --- |
| `model` | Per-invocation model override for the spawned agent. Accepted values include Claude Code aliases and recognized model names. | `subagent_controls.child_task.model_tier.status: supported` only after the runtime accepts and resolves the model. |
| `run_in_background` | Requests asynchronous background execution. Agents run in the background by default; `false` requests synchronous execution. Runtime fork-mode and background-task settings can override or reject this. | `subagent_controls.background_agent.status` and `child_identifiers.background_agent` depend on the actual output variant. |
| `name` | Assigns a name to the spawned agent for correlation and mention routing when supported. | `child_identifiers.child_task.parent_visibility: correlatable` when the parent can use the name to track the child. |
| `isolation` | Requests worktree or remote isolation for the agent's changes. | Delegation isolation metadata; keep it runtime-owned until AO-035 defines cross-runtime GUI/manual handoff semantics. |

The current documented Agent/Task input schema does not include an `effort` field. Do not claim per-invocation Agent tool effort control unless a target runtime exposes a newer schema or an observed tool call with an effort field. Effort may still be set by subagent definition frontmatter, skill frontmatter for forked skills, session launch flags, settings, environment, or runtime defaults. Record those paths separately so AO-019 can distinguish child model support from child effort support.

Agent tool outputs can expose child identifiers and model observations:

- `completed` output returns `agentId`, `agentType`, result content, `resolvedModel`, optional `modelsUsed`, token and duration summaries, and retained worktree path or branch when applicable.
- `async_launched` output returns an `agentId`, asynchronous status, prompt, output file, and backgrounding-time `resolvedModel` when supported.
- `remote_launched` output returns a remote `taskId` and `sessionUrl`.

Use those fields as runtime-owned evidence for `child_identifiers.*` and `current_session_observation` of the child boundary. A `resolvedModel` proves the model the child started on or reached by the documented transition; it does not prove parent effort unless an effort field or request telemetry also exists.

## Current-Session Observation And In-Session Correction

Claude Code can expose current and child controls through several runtime-owned observation paths. Normalize each observation through AO-019 before AO-032 uses it.

| Observation path | Visible facts | AO use |
| --- | --- | --- |
| `/status` | Shows settings and active settings sources; it is useful for configuration diagnostics, but current documentation does not make it the primary machine-readable source for live model and effort. | Use as user-visible confirmation or troubleshooting evidence, not as a structured probe result unless the operator records the exact visible model or effort. |
| Status line JSON | `model.id`, `model.display_name`, `effort.level`, `thinking.enabled`, session ID, transcript path, version, workspace, and agent/worktree facts. `effort.level` is absent when the current model does not support effort. | Preferred structured current-session observation for active model and live effort when a status line or equivalent script can read it fresh. |
| Subagent status line JSON | Per-visible-child `id`, `name`, `type`, `status`, `model`, `effort`, context window, token count, and cwd. The child `effort` reports the configured value and may differ from what the model applies if unsupported. | Use for parent-visible child row observation; treat configured effort as weaker than request telemetry unless separately verified. |
| Monitoring or OpenTelemetry request events | API request and token events can include model, query source, speed, effort, agent, skill, plugin, marketplace, MCP server, and MCP tool attribution. | Strong evidence for applied model or effort on a request when available and fresh, but adapter-owned and optional. |
| Agent tool result | `resolvedModel`, `modelsUsed`, and child identifiers for completed or backgrounded agents. | Evidence for child model resolution and identifier visibility. |
| Hooks | `PreModelSwitch` and `PostModelSwitch` receive switch source and model fields; command hooks receive JSON on stdin. | Evidence for switch attempts and outcomes, not a general effort observation path. |
| Bash environment | Skill commands can see `CLAUDE_SESSION_ID`, `CLAUDE_EFFORT`, `CLAUDE_SKILL_DIR`, and `CLAUDE_PROJECT_DIR`. Hooks may use `CLAUDE_ENV_FILE` to persist environment variables for later Bash commands. | Useful for shell-level correlation and active skill effort adaptation. Environment values are not enough to prove model tier, and persisted Bash variables are not runtime control enforcement. |

Do not assume the model itself can introspect the active model or effort. The current model can be made model-visible only through ordinary prompt/context mechanisms, such as a status-line-derived instruction, a `PostModelSwitch` hook that emits guidance, or skill content that explicitly injects the needed observation. Shell-visible values such as `CLAUDE_EFFORT` are available to the invoked shell command, not automatically to the model, unless the command output is added to context.

In-session `/model` and `/effort` behavior:

- `/model <alias-or-name>` or the model picker changes the session model after any required cache, usage-credit, hook, account, or policy confirmation. In interactive sessions, a confirmed change applies to the next request Claude Code makes in the current turn. If the request is blocked by a `PreModelSwitch` hook, rejected as an unrecognized model, denied by policy, or dismissed at a required consent prompt, preserve the existing model and record `switch_attempt.model_tier.status: rejected` or `approval_required` with `effective_controls.model_tier: observed`.
- `/effort <level>`, the effort slider in `/model`, and `/effort auto` change the session effort after any required cache warning confirmation. In interactive sessions, a confirmed change applies to the next request Claude Code makes in the current turn. If the selected level is unsupported by the active model, Claude Code may fall back to the highest supported level at or below the requested level; record the effective effort if observable rather than the requested effort.
- The `--model` and `--effort` flags apply only to the launched session. They are launch controls, not current-session correction controls for an already-running child.
- `ANTHROPIC_MODEL`, `ANTHROPIC_DEFAULT_MODEL`, model-family environment overrides, `CLAUDE_CODE_EFFORT_LEVEL`, and settings keys can affect future launches or the current process according to Claude Code's precedence rules. Keep these as concrete runtime mapping details and normalize only the observed effective control.
- Prompt instructions such as asking for deeper thinking are not model or effort enforcement. The documented `ultrathink` keyword is prompt-level guidance for a turn; it does not change the effort value sent to the API, so AO should classify it as `prompt_guidance_only` rather than direct reasoning-effort enforcement.

If AO-032 requires stronger controls before substantive work, prefer a fresh status-line or telemetry observation. If that is unavailable, ask the user or relaunch through known launch controls. Continue with recommendation-only guidance only when the fallback is adequate for the task consequence, ambiguity, and verification policy.

## Parent-Side CLI Launch Adapter

This is the executable parent-side adapter surface for a launcher that has already produced a valid abstract `launch_directive`. It is intentionally located in this Claude Code-owned mapping because it names the Claude Code command-line controls. It does not claim that an already-running child can change its launch model or effort.

### Inputs And Preconditions

The parent supplies:

- the `launch_directive` from `references/launch-contract.md`;
- a working directory or repository target selected by the parent; and
- an optional session name.

Before dispatch, the parent must:

1. Confirm that `effective_launch.may_launch` is `true`.
2. Normalize this runtime's approval mechanism through `../launch-approval-gates.md` and confirm that `approval_gate.may_create_child` is `true`. A pending, denied, or unavailable required gate does not permit session creation; use its `request_approval`, `pause_for_review`, or `block` result instead.
3. Confirm that the requested tier and effort have entries in the table above and that both controls have status `mapped`.
4. Confirm that the installed Claude Code CLI exposes `--model` and `--effort`, and that the selected model supports the requested effort. If the CLI rejects the effort, it must report the effective fallback rather than infer that the request succeeded.
5. Confirm that `child_task_prompt` contains the portable sections required by `references/launch-directive-fixtures.md`: Objective, Scope, Routed context boundary, Selected execution profile, Verification, Escalation, and Durable persistence.
6. Keep concrete launch values out of that prompt. They are command-line launch metadata, not child instructions.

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

The current mapping applies `small -> haiku`, `standard -> sonnet`, and `strong -> opus`; `frontier` resolves to the highest available adequate selection after its required account, policy, and side-effect approvals. It applies the shared `low`, `medium`, and `high` effort values directly. Newer runtime-only levels such as `xhigh`, `max`, and `ultracode` remain refinements, never replacements for the shared `high` value.

### Fallback And Result Record

This runtime-owned result projects into the shared durable audit record in `../launch-result-record.md`; the abstract profile, control statuses, approval-gate decision, fallback status, child identifier, and next action are recorded there without the concrete model alias and effort values. This mapping owns its concrete approval mechanics and projects only the normalized result from `../launch-approval-gates.md`.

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
  state: created | queued | manually_required | started_with_unknown_controls | not_launched | rejected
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

This UI result also projects into the shared durable audit record in `../launch-result-record.md`; only the abstract profile, control statuses, fallback status, child identifier, and next action are recorded there, not the concrete UI surface labels or model and effort values.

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
  state: created | queued | manually_required | started_with_unknown_controls | not_launched | rejected
next_required_action: none | ask_user | request_approval | pause_for_review | block
evidence:
  documented_controls:
    - <documentation-backed controls used before dispatch>
  runtime_observed_controls:
    - <operator-observed task-chip controls, or empty>
```

For agent view, `model_tier` and `reasoning_effort` are `mapped` only when the launcher sets both dispatch defaults before submitting the child prompt and the runtime does not reject or clamp them in a way that makes the fallback inadequate. For a desktop task chip with no documented model or effort controls, mark session creation `mapped` and mark model or effort controls `unavailable`; route through the agent-view or CLI path if the task risk requires enforced controls. Recommendation-only prompt guidance is acceptable only when the available runtime remains adequate for the task's consequence, ambiguity, and verification policy.

## Child Prompt Additions

Compile the child prompt with `../child-prompt-compiler.md`; this mapping does not fork the prompt structure. The compiled prompt carries the abstract profile, routed context boundary, verification requirements, escalation boundaries, durable context expectations, and the launch-control disclosure. Concrete Claude Code model aliases and effort values are applied through task-chip, agent-view, or CLI launch controls whenever available, not embedded in that prompt. When this mapping records a control as `recommendation_only` or `unavailable`, the compiler adds the fallback disclosure for it.

## AO-014 Fixture Projections

Use `../launch-directive-fixtures.md` as the abstract source; this section supplies the concrete Claude Code controls for either a CLI/session launch or a task-chip launch before dispatch.

| Fixture | `model_tier` control | `reasoning_effort` control | Other launch-control outcome | Expected result |
| --- | --- | --- | --- | --- |
| `claude-code-standard-task-or-session` | `standard` -> `sonnet` (`mapped`) | `medium` -> `medium` (`mapped`) | `delegation: none` is `mapped` | Create the child task/session with the selected model and effort controls. |
| `strong-inline-review-fallback` | `strong` -> `opus` (`mapped`) | `high` -> `high` (`mapped`) | `implementation_plus_review` is `recommendation_only` unless a separate task/session launch path exists | Create the bounded child task/session; require its inline review and review pause. |
| `frontier-approval-or-unavailable` | strongest available `opus`-class selection (`approval_required` while account, policy, or side-effect approval is pending) | `high` -> `high` (`mapped`) | `human_gate` is `approval_required` | Do not dispatch before approval. If the task-chip or CLI has no adequate model control, mark it `unavailable` and block rather than silently weakening the launch. |

If a task chip lacks documented or runtime-observed model or effort fields but the CLI/session or agent-view path exposes them, use the CLI/session or agent-view path and record that the task-chip control was unavailable. If no path can apply the needed control, retain the abstract request in the child prompt and classify the result as `recommendation_only` only when its fallback is adequate; otherwise do not launch.

## AO-035 Parallel GUI And Manual Handoff Projection

Use `../parallel-gui-manual-handoff.md` when Claude Code is one surface in a cross-runtime parallel launch plan. This runtime-owned mapping projects Claude Code-specific surfaces into the portable result shape as follows:

| Claude Code surface | Programmatic dispatch | Manual dispatch | Parent-visible child identifier | Progress observation | Cancellation | Result collection |
| --- | --- | --- | --- | --- | --- | --- |
| Agent-view row | Supported when the parent can open agent view with mapped dispatch defaults and submit each child prompt before the row starts. | Required when a human must select dispatch defaults, confirm permissions, or submit the row. | Returned or correlatable only when the row/session id, name, or status output is visible to the parent. | Supported when the row status or child status line is visible or queryable; otherwise manual. | Supported only when the row exposes a stop control; otherwise manual or unknown. | Supported when the row output can be read by the parent; otherwise manual transfer is required. |
| Forked skill | Supported when skill frontmatter and invocation start a forked child with accepted model and effort controls. | Required when the human must select the skill, approve isolation, or confirm child controls. | Returned, correlatable, or unknown based on invocation output and visible child rows. | Supported when forked-child status is visible; unknown when only final parent text appears. | Supported only with an exposed child stop control. | Supported when the parent receives the forked result or can read the child output; otherwise manual. |
| Background agent | Supported when the Agent surface launches an asynchronous child and returns a child or remote task id. | Required when the human must approve backgrounding, isolation, remote execution, or model controls. | Returned when the output includes an agent or task id; correlatable when only a name or output path is available. | Supported when status rows, output files, or telemetry can be inspected; otherwise manual. | Supported only when a child stop or cancel path exists. | Supported when the parent can await, read output, or inspect the retained worktree; otherwise manual. |
| Desktop task chip | Not treated as programmatic dispatch unless a parent tool can click it under the user's authority and verify controls. | Supported as a prepared handoff when the human must click the chip. Because per-chip model and effort controls are not documented here, use another launch path when enforcement is required. | Pending user action until clicked; afterward returned, correlatable, or unknown based on the created session. | Manual by default unless the created session can be observed. | Manual by default unless the created session exposes cancellation. | Manual by default unless the created session is correlated and readable. |
| CLI/session launch | Supported for a top-level child session when the parent launches the process with mapped controls before the child prompt. | Manual when the parent can only give the user command instructions or needs user approval before execution. | Returned or correlatable only when the runtime emits a session id, task id, row, output path, or chosen name. | Supported when the parent can monitor the process or associated child record. | Supported when the parent owns the process or runtime stop path; otherwise manual. | Supported for process output or a recorded child result; otherwise manual. |

Claude Code should return `manually_required` when the parent prepares a task chip, agent-view row, forked skill, or background-agent instruction but the human still must click, choose controls, or approve. It should return `started_with_unknown_controls` when a child exists but the parent cannot verify whether requested model or effort controls were accepted, including cases where a configured child effort may differ from the applied effort. It should return `not_launched` when the available surface cannot apply required controls and the profile does not permit recommendation-only fallback.

## AO-024 Parallel Context Scan Projection

Use `../parallel-context-scan-launch.md` before starting more than one scan child. Agent-view rows, forked skills, background agents, or CLI sessions may carry only scopes labeled `independent_read_only`, with bounded manifests, expected output shapes, and `may_write: false`; no scan child owns implementation, approval, or a parent conclusion. Normalize `../launch-approval-gates.md` for each child before dispatch or manual handoff.

When a supported surface can run the scans concurrently and return or correlate their outputs, the parent collects them and reconciles every required result before an edit, conclusion, merge, or dependent side effect. When it cannot, perform the identical focused scans sequentially only when that costs latency rather than safety. Task chips or a manual surface remain `manually_required` until the human launches them; a prepared prompt cannot bypass the approval or reconciliation boundary.

## AO-025 Implementation-Plus-Review Projection

Use `../implementation-plus-review-launch.md` for `implementation_plus_review`. When agent-view rows, forked skills, background agents, or CLI sessions can launch, observe, and collect distinct children with adequate controls, launch the implementer only after its own `../launch-approval-gates.md` decision permits it. The parent then reconciles implementation output into bounded changed surfaces, verification evidence, known gaps, and review questions before launching the reviewer. Compile a separate reviewer prompt through `../child-prompt-compiler.md` with its own abstract review profile; the reviewer is read-only and cannot commit, merge, push, approve, or modify the implementation.

Evaluate the reviewer approval gate separately; a permitted implementer does not authorize reviewer creation, a broader review scope, or relaunch. The parent reconciles review output before any required commit, merge, push, or dependent side effect. If independent reviewer dispatch, observation, collection, or adequate controls are unavailable, record the explicit `inline_second_pass` fallback. A task chip or manual surface remains `manually_required`, and if true independence is material, the parent pauses for review rather than calling inline work independent.

## AO-026 Human-Gate Projection

Use `../human-gate-launch.md` for `human_gate`. Before this mapping dispatches a session or prepares a task-chip/manual handoff, the parent uses the existing normalized `../launch-approval-gates.md` result to prepare the bounded action, explicit side-effect category, approval scope, and safe fallback. Pending, denied, unavailable, or out-of-scope approval leaves the session `not_launched` or `manually_required`; prompt guidance or a prepared task chip is never approval. Concrete approval controls and identifiers remain runtime-owned.
