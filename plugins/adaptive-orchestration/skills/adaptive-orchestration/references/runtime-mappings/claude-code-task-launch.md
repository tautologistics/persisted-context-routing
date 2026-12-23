# Claude Code Task Launch Mapping

This runtime-owned mapping adapts a launch directive into Claude Code task or session creation controls. Concrete Claude Code model aliases, effort flags, and task-chip controls are intentionally confined to this file.

Refresh this mapping against current Claude Code documentation and the user's installed version before using it, because model aliases, effort levels, skill frontmatter, subagent schemas, hook fields, and UI task controls can change. This mapping was refreshed on 2026-12-23 against the Claude Code CLI reference, model configuration, environment variables, commands, skills, subagents, hooks, status line, monitoring, permissions, Agent SDK tool schema, agent-view documentation, and desktop task-chip documentation (now titled suggested tasks). Local, no-dispatch checks covered `--help` for the Claude Code 2.1.236 CLI on `PATH` and the 2.1.355 CLI bundled with the desktop app, plus the Agent and session-start tool schemas exposed to the refreshing desktop session. Both CLIs list `--model`, `--effort` (`low` through `max`), and the agent-view `--model`/`--effort` dispatch defaults.

The two installed versions are not equivalent. The documentation requires 2.1.292 for per-invocation Agent `effort`, 2.1.299 for agent-view `/effort`, 2.1.321 for Fable 5.2, and 2.1.354 for Opus 5.6 and Sonnet 5.6. A launcher that runs the 2.1.236 `claude` on `PATH` must not assume any of those.

## Runtime Mapping Schema Conformance

This mapping conforms to `../runtime-mapping-schema.md`. A launcher must pass this block through `scripts/verify-runtime-mapping-schema.mjs` before using the mapping as a launch-control source.

```yaml
# runtime-mapping-conformance
runtime_mapping_schema_version: 1
refresh_metadata:
  last_refreshed: 2026-12-23
  sources:
    - Claude Code CLI reference, model configuration, environment variables, commands, skills, subagents, hooks, status line, monitoring, and permissions documentation
    - Agent SDK tool schema, agent-view documentation, and desktop suggested-task documentation
    - Local help-output checks of the installed CLI versions and the tool schemas exposed to a desktop session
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
- Agent tool input `model`, `effort`, background, and isolation fields, with the previous Task name retained as an alias in SDK-visible schemas;
- status-line and subagent-status-line JSON fields that can expose current or child model and effort values;
- hooks that can observe or gate model switches, plus Bash environment fields that can persist session environment but do not themselves prove model or effort;
- desktop suggested tasks (task chips) whose `Options` button can change environment, model, worktree, or permissions before the new session starts; the documentation does not document a per-suggestion effort field.

Where a task chip offers a documented or runtime-observed control, the adapter sets it before dispatching the child and records which kind of evidence applies. Where it offers none for a required control, the adapter launches through the CLI or agent-view controls instead.

## Launch Control Mapping

Portable default mapping:

| Abstract field | Abstract value | Claude Code launch value | Launch status | Notes |
| --- | --- | --- | --- | --- |
| `model_tier` | `small` | `haiku` | `mapped` | Fast, simple tasks. |
| `model_tier` | `standard` | `sonnet` | `mapped` | Lighter, well-scoped tasks. |
| `model_tier` | `strong` | `opus` | `mapped` | Documented starting point for most coding and complex, multi-step work. |
| `model_tier` | `frontier` | `fable` | `mapped` or `approval_required` | Hardest and longest-running tasks. Not a default on any plan; use only when account access, usage-credit consent, and user/project policy allow it. |
| `reasoning_effort` | `low` | `low` | `mapped` | Use for direct, low-risk work. |
| `reasoning_effort` | `medium` | `medium` | `mapped` | Balanced effort. |
| `reasoning_effort` | `high` | `high` | `mapped` | Deep reasoning. |

Alias resolution depends on version and provider. On the Anthropic API with a current CLI, `opus` is Opus 5.6, `sonnet` is Sonnet 5.6, `haiku` is Haiku 5.5, and `fable` is Fable 5.2; other providers can resolve `haiku` to Haiku 4.5, for which no effort support is documented. Organization restrictions, environment pins, and older CLIs can resolve an alias to an earlier model. In non-interactive mode a Fable request that bills to usage credits is billed without asking, so clear the approval gate before dispatch.

The effort values are `low`, `medium`, `high`, `xhigh`, and `max`, subject to the model: an unsupported level falls back to the highest supported level at or below it, and an organization or settings cap lowers it, silently in some output modes. `CLAUDE_CODE_EFFORT_LEVEL` overrides launch flags and frontmatter. Current Fable, Opus, Sonnet, and Haiku models default to `medium`, so set the mapped effort explicitly. `ultracode` is a session setting rather than an effort level. A mapping may use `xhigh`, `max`, or `ultracode` only as runtime-owned refinements when the profile's consequence, ambiguity, repeated failure, or explicit user instruction justifies exceeding the shared `high` abstraction.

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
| `model` | Model for the turn when the user invokes the skill by name. When Claude invokes the skill, the session keeps its model, and plan mode, auto mode, or model restrictions can do the same. `inherit` keeps the active model. | `in_session_controls.model_tier.status: supported` for the current turn only for a user-typed invocation the runtime accepts; otherwise `unavailable` or `approval_required`. |
| `effort` | Selects the effort level while the skill is active. It overrides the session effort for the active skill turn and defaults to inheriting the session value. Available levels depend on the selected model. | `in_session_controls.reasoning_effort.status: supported` with `effect_timing: current_turn` when accepted; if the model clamps or rejects the value, record the effective fallback rather than the requested value. |
| `context: fork` | Runs the skill in its own subagent context. The subagent does not receive the parent conversation history, so the skill content must carry the task. | `subagent_controls.forked_skill_or_session.status: supported` when the target version supports forked skill execution. |
| `agent` | Selects which subagent type runs the forked skill when `context: fork` is set. | Treat as child-launch routing metadata, not a shared profile field. |
| `background` | Applies only with `context: fork`. The default background behavior is asynchronous; `false` waits for the forked subagent result in the invoking turn when the target version supports it. | `child_identifiers.forked_skill_or_session` is `returned`, `correlatable`, or `not_returned` based on observed output from that invocation, not from the frontmatter alone. |

For `context: fork`, the skill `model` value acts as the forked subagent's per-invocation model and the skill `effort` value sets the forked subagent's effort, without changing the main session. Record the child effort as configured rather than observed unless telemetry or a hook confirms the applied value.

Skill `model` and `effort` are turn-scoped controls. They are valid direct enforcement for the active skill invocation only after the runtime accepts them, and they are not a durable session-default change unless the operator also uses a documented persistent setting outside the skill.

### Subagent Definition Controls

Claude Code subagent definitions may set model, effort, tools, permissions, MCP servers, hooks, foreground/background preference, memory, and related execution metadata. For adaptive orchestration:

| Subagent surface | Runtime-owned behavior | AO normalized fact |
| --- | --- | --- |
| Subagent frontmatter `model` | Selects the model for that subagent run. A per-invocation `model` takes precedence, and the field takes precedence over `CLAUDE_CODE_SUBAGENT_MODEL`; allowlists and host settings can still override it. | `subagent_controls.child_task.status: supported` for model tier when accepted; `current_session_observation.active_model` for the parent is unchanged. |
| Subagent frontmatter `effort` | Selects configured effort for the subagent. A per-invocation `effort` overrides it, and `CLAUDE_CODE_EFFORT_LEVEL` overrides both. With neither set, effort comes from the spawning context, then `CLAUDE_CODE_SUBAGENT_EFFORT`, then the session level (session level only for a child on the main model). | Record effort support only when documentation or observed schema exposes it. Use `observation: observable` only for the configured child value unless a request telemetry path verifies the applied value. |
| `--agent` or `agent` setting | Starts the main session using a subagent's system prompt, tool restrictions, and model. The choice persists on resume when the agent still exists. | Treat as a session launch control, not a child subagent launch. |
| Subagent hooks | Run for that subagent lifecycle and tool calls when the folder trust rules allow them. | Useful for enforcement or audit around child behavior, but not proof of model or effort unless the hook input includes the needed fields. |

`CLAUDE_CODE_SUBAGENT_MODEL` sets only the default model for subagents that have none assigned. `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` forces one model onto subagents and ignores per-invocation and frontmatter values, apart from documented exceptions such as conversation forks. A runtime probe must record a force override as the effective child model source; shared policy should see only whether the requested abstract tier was supported, unavailable, approval-required, or unknown.

### Agent Or Task Tool Controls

The SDK-visible built-in tool schema names `Agent`; the previous `Task` name is still accepted as an alias and can appear in backward-compatible tool lists. The input schema currently documents these AO-relevant fields:

| Tool input field | Runtime-owned behavior | AO normalized fact |
| --- | --- | --- |
| `model` | Per-invocation model override for the spawned agent. Accepts the aliases `sonnet`, `opus`, `haiku`, or `fable`, not full model IDs. | `subagent_controls.child_task.model_tier.status: supported` only after the runtime accepts and resolves the model. |
| `effort` | Per-invocation effort (`low` to `max`) for a non-fork subagent, on 2.1.292 or later. It overrides the definition's `effort`. The runtime passes it when asked for a specific effort. | `subagent_controls.child_task.reasoning_effort.status: supported` on a qualifying version; a fork runs at the parent's controls, so record `unavailable` there. |
| `run_in_background` | Requests asynchronous background execution. Agents run in the background by default; `false` requests synchronous execution. Runtime fork-mode and background-task settings can override or reject this. | `subagent_controls.background_agent.status` and `child_identifiers.background_agent` depend on the actual output variant. |
| `name` | Assigns a name to the spawned agent for correlation and mention routing when supported. | `child_identifiers.child_task.parent_visibility: correlatable` when the parent can use the name to track the child. |
| `isolation` | Requests worktree or remote isolation for the agent's changes. | Delegation isolation metadata; keep it runtime-owned until AO-035 defines cross-runtime GUI/manual handoff semantics. |

The documented Agent/Task input schema includes an `effort` field, and the refreshing desktop session exposed both `model` and `effort`. Claim per-invocation effort only when the target version is new enough or its observed tool schema shows the field. Definition frontmatter, forked-skill frontmatter, session launch flags, settings, and environment remain separate paths; record which one applied so AO-019 can distinguish child model support from child effort support. Tool schemas vary by surface: that observed schema listed no `name` or `run_in_background` field.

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
| Status line JSON | `model.id`, `model.display_name`, `effort.level`, `thinking.enabled`, session ID, transcript path, version, workspace, and agent/worktree facts. `effort.level` is the session setting, not one a skill, subagent, or keyword set, and is absent when the model does not support effort. | Preferred structured current-session observation for active model and session effort when a status line or equivalent script can read it fresh. |
| Subagent status line JSON | Not re-verified on 2026-12-23: the setting name is still present in the installed desktop CLI, but its documented field list was not found. `/tasks` documents each subagent's model and any effort set for it. | Treat status-line child fields as `unknown` until observed on the target version; `/tasks` is user-visible confirmation of configured values, not request telemetry. |
| Monitoring or OpenTelemetry request events | API request and token events can include model, query source, speed, effort, agent, skill, plugin, marketplace, MCP server, and MCP tool attribution. | Strong evidence for applied model or effort on a request when available and fresh, but adapter-owned and optional. |
| Agent tool result | `resolvedModel`, `modelsUsed`, and child identifiers for completed or backgrounded agents. | Evidence for child model resolution and identifier visibility. |
| Hooks | `PreModelSwitch` and `PostModelSwitch` receive `from_model`, `to_model`, and switch source. Tool, `Stop`, and `SubagentStop` hook input includes `effort.level`, including a skill's or subagent's level. | Evidence for switch outcomes and for the effort setting when the hook ran. |
| Bash environment | Skill content substitutes `CLAUDE_SESSION_ID`, `CLAUDE_EFFORT`, `CLAUDE_SKILL_DIR`, and `CLAUDE_PROJECT_DIR`, and Bash and hook processes receive `CLAUDE_EFFORT`. Hooks may use `CLAUDE_ENV_FILE` to persist environment variables for later Bash commands. | Useful for correlation and effort-aware skill behavior. These are not evidence of model tier, and persisted variables are not runtime control enforcement. |

Do not assume the model itself can introspect the active model or effort. The current model can be made model-visible only through ordinary prompt/context mechanisms, such as a status-line-derived instruction, a `PostModelSwitch` hook that emits guidance, or skill content that explicitly injects the needed observation. Shell-visible values such as `CLAUDE_EFFORT` are available to the invoked shell command, not automatically to the model, unless the command output is added to context.

In-session `/model` and `/effort` behavior:

- `/model <alias-or-name>` or the model picker changes the session model after any required cache, usage-credit, hook, account, or policy confirmation. In interactive sessions, a confirmed change applies to the next request Claude Code makes in the current turn. If the request is blocked by a `PreModelSwitch` hook, rejected as an unrecognized model, denied by policy, or dismissed at a required consent prompt, preserve the existing model and record `switch_attempt.model_tier.status: rejected` or `approval_required` with `effective_controls.model_tier: observed`.
- `/effort <level>`, the effort slider in `/model`, and `/effort auto` change session effort after any required cache warning confirmation. In a terminal session the new level applies to the next message sent; it reaches a turn already in progress only if a message is queued during it. An unsupported level falls back to the highest supported level at or below it; record the effective effort if observable rather than the requested one.
- The `--model` and `--effort` flags apply only to the launched session. They are launch controls, not current-session correction controls for an already-running child.
- `ANTHROPIC_MODEL`, `ANTHROPIC_DEFAULT_MODEL`, model-family environment overrides, `CLAUDE_CODE_EFFORT_LEVEL`, and settings keys can affect future launches or the current process according to Claude Code's precedence rules. Keep these as concrete runtime mapping details and normalize only the observed effective control.
- Prompt instructions such as asking for deeper thinking are not model or effort enforcement. The `ultrathink` keyword adds in-context guidance and, on recent versions, supported models, and specific typed-prompt surfaces, can raise that turn to `xhigh`. A launcher-composed child prompt is not a documented surface for that, so classify it as `prompt_guidance_only`.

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
4. Confirm that the installed Claude Code CLI exposes `--model` and `--effort`, and that the selected model supports the requested effort without `CLAUDE_CODE_EFFORT_LEVEL` or an effort cap overriding it. If the CLI rejects the effort, it must report the effective fallback rather than infer that the request succeeded.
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

The current mapping applies `small -> haiku`, `standard -> sonnet`, and `strong -> opus`; `frontier -> fable` applies only after its required account, policy, and side-effect approvals. It applies the shared `low`, `medium`, and `high` effort values directly. Newer runtime-only levels such as `xhigh`, `max`, and `ultracode` remain refinements, never replacements for the shared `high` value.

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

On 2.1.299 or later, `/effort <level>` in the dispatch input also sets the effort for sessions dispatched afterward. On older versions, set effort with the `claude agents --effort` dispatch default. A dispatch-input `/model` choice also replaces a subagent definition's `model`.

### Desktop Task-Chip Path

Current desktop documentation calls task chips suggested tasks. `Start session` runs the work in a separate session, and `Options` can first change its environment, model, worktree, or permissions. No effort control is documented there. The session-start tool observed in the refreshing desktop session also accepted `model` (the same family or cheaper than the parent) and `effort` (at or below the parent) for fresh sessions; this is runtime-observed, differs by surface, and was not exercised.

For adaptive orchestration, classify the desktop task-chip path as:

| Control | Status | Behavior |
| --- | --- | --- |
| Task chip creates new session | `mapped` when available | Use the chip only as the pre-dispatch session creation affordance. |
| Task-chip model selection | `mapped` when `Options` or an observed model field is available, otherwise `unavailable` | Set the model before the session starts. A field limited to the parent's tier or lower cannot satisfy a higher request. |
| Task-chip effort selection | `unavailable` unless runtime-observed | An observed effort field limited to the parent's level or lower cannot satisfy a higher request. Otherwise use agent-view or CLI launch controls when effort enforcement is required. |

A runtime-owned adapter may mark effort `mapped` on a task chip only after it records the observed control and verifies that the value applies before the session is created. When a required control is missing, use the documented agent-view or CLI path.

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

For agent view, `model_tier` and `reasoning_effort` are `mapped` only when the launcher sets both dispatch defaults before submitting the child prompt and the runtime does not reject or clamp them in a way that makes the fallback inadequate. For a desktop task chip, mark session creation `mapped` and mark each model or effort control it does not offer `unavailable`; route through the agent-view or CLI path if the task risk requires enforced controls. Recommendation-only prompt guidance is acceptable only when the available runtime remains adequate for the task's consequence, ambiguity, and verification policy.

## Child Prompt Additions

Compile the child prompt with `../child-prompt-compiler.md`; this mapping does not fork the prompt structure. The compiled prompt carries the abstract profile, routed context boundary, verification requirements, escalation boundaries, durable context expectations, and the launch-control disclosure. Concrete Claude Code model aliases and effort values are applied through task-chip, agent-view, or CLI launch controls whenever available, not embedded in that prompt. When this mapping records a control as `recommendation_only` or `unavailable`, the compiler adds the fallback disclosure for it.

## AO-014 Fixture Projections

Use `../launch-directive-fixtures.md` as the abstract source; this section supplies the concrete Claude Code controls for either a CLI/session launch or a task-chip launch before dispatch.

| Fixture | `model_tier` control | `reasoning_effort` control | Other launch-control outcome | Expected result |
| --- | --- | --- | --- | --- |
| `claude-code-standard-task-or-session` | `standard` -> `sonnet` (`mapped`) | `medium` -> `medium` (`mapped`) | `delegation: none` is `mapped` | Create the child task/session with the selected model and effort controls. |
| `strong-inline-review-fallback` | `strong` -> `opus` (`mapped`) | `high` -> `high` (`mapped`) | `implementation_plus_review` is `recommendation_only` unless a separate task/session launch path exists | Create the bounded child task/session; require its inline review and review pause. |
| `frontier-approval-or-unavailable` | `fable` (`approval_required` while account, policy, or side-effect approval is pending) | `high` -> `high` (`mapped`) | `human_gate` is `approval_required` | Do not dispatch before approval. If the task-chip or CLI has no adequate model control, mark it `unavailable` and block rather than silently weakening the launch. |

If a task chip lacks documented or runtime-observed model or effort fields but the CLI/session or agent-view path exposes them, use the CLI/session or agent-view path and record that the task-chip control was unavailable. If no path can apply the needed control, retain the abstract request in the child prompt and classify the result as `recommendation_only` only when its fallback is adequate; otherwise do not launch.

## AO-035 Parallel GUI And Manual Handoff Projection

Use `../parallel-gui-manual-handoff.md` when Claude Code is one surface in a cross-runtime parallel launch plan. This runtime-owned mapping projects Claude Code-specific surfaces into the portable result shape as follows:

| Claude Code surface | Programmatic dispatch | Manual dispatch | Parent-visible child identifier | Progress observation | Cancellation | Result collection |
| --- | --- | --- | --- | --- | --- | --- |
| Agent-view row | Supported when the parent can open agent view with mapped dispatch defaults and submit each child prompt before the row starts. | Required when a human must select dispatch defaults, confirm permissions, or submit the row. | Returned or correlatable only when the row/session id, name, or status output is visible to the parent. | Supported when the row status or child status line is visible or queryable; otherwise manual. | Supported only when the row exposes a stop control; otherwise manual or unknown. | Supported when the row output can be read by the parent; otherwise manual transfer is required. |
| Forked skill | Supported when skill frontmatter and invocation start a forked child with accepted model and effort controls. | Required when the human must select the skill, approve isolation, or confirm child controls. | Returned, correlatable, or unknown based on invocation output and visible child rows. | Supported when forked-child status is visible; unknown when only final parent text appears. | Supported only with an exposed child stop control. | Supported when the parent receives the forked result or can read the child output; otherwise manual. |
| Background agent | Supported when the Agent surface launches an asynchronous child and returns a child or remote task id. | Required when the human must approve backgrounding, isolation, remote execution, or model controls. | Returned when the output includes an agent or task id; correlatable when only a name or output path is available. | Supported when status rows, output files, or telemetry can be inspected; otherwise manual. | Supported only when a child stop or cancel path exists. | Supported when the parent can await, read output, or inspect the retained worktree; otherwise manual. |
| Desktop task chip | Not treated as programmatic dispatch unless a parent tool can click it under the user's authority and verify controls. | Supported as a prepared handoff when the human must click the chip. Model can be chosen before start; use another launch path when effort, or a model the chip cannot offer, must be enforced. | Pending user action until clicked; afterward returned, correlatable, or unknown based on the created session. | Manual by default unless the created session can be observed. | Manual by default unless the created session exposes cancellation. | Manual by default unless the created session is correlated and readable. |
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
