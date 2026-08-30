# Claude Code Launch Verification Harness

Use this focused AO-017 harness after changing the Claude Code parent-side CLI launch mapping. It verifies the narrow claim: a parent sends mapped model and effort values in the same Claude Code command before the child session starts, rather than recommending them only in the child prompt.

## Safe, Repeatable Source Check

From the repository root, run:

```sh
node scripts/verify-claude-code-launch-adapter.mjs
```

The check does not start Claude Code or modify the repository. It fails when the Claude Code mapping no longer:

- obtains mapped model and effort values before dispatch;
- sends both controls with the child prompt in one CLI invocation;
- keeps concrete values out of the child prompt;
- records a session identifier only when the runtime exposes one; or
- distinguishes unavailable, recommendation-only, rejected, and not-launched fallback outcomes.

It also scans the portable shared core for Claude Code aliases and CLI flags. Concrete values remain confined to the Claude Code mapping.

For AO-018 task-chip or agent-view mapping changes, run:

```sh
node scripts/verify-claude-code-task-chip-path.mjs
```

This source check verifies the documented agent-view dispatch-default path, the conservative desktop task-chip fallback, the abstract child prompt boundary, and the compact UI result record. It fails if the mapping claims undocumented task-chip model or effort fields as confirmed controls, or if Claude Code-specific aliases, flags, task-chip labels, or command names leak into shared core policy files.

For AO-033 skill, forked-skill, subagent, background-agent, and in-session correction mapping changes, run:

```sh
node scripts/verify-claude-code-skill-subagent-controls.mjs
```

This source check verifies the Claude Code-owned mapping covers skill frontmatter `model` and `effort`, forked-skill `context: fork` routing, `agent` and `background` behavior, subagent frontmatter controls, Agent/Task model-only invocation, parent-visible background identifiers, current model and effort observation, hook and Bash environment boundaries, `/model` and `/effort` correction timing, rejected-switch behavior, and conservative task-chip model and effort fallback. It also scans shared core references for Claude Code-specific aliases, commands, environment variables, hook names, and tool labels.

## Optional Local CLI Observation

Run this only when the parent is authorized to start a small, no-side-effect Claude Code session and has verified the installed CLI version. Start from the low-risk shape in `launch-directive-fixtures.md`; the objective must remain read-only or documentation-only.

1. Prepare the directive and run its prelaunch checks.
2. Verify the installed CLI documents both `--model` and `--effort` for the target session.
3. Launch the session with the directive's mapped values and abstract child prompt in the same command.
4. Record a runtime-emitted child session identifier when available, or the explicitly assigned session name as a local correlation value. Do not claim a background task was created from print-mode output alone.
5. If either launch control is unavailable or rejected, do not claim prompt guidance applied it. Keep the abstract profile, record `unavailable` or `recommendation_only`, and continue only if the fixture's low-risk fallback is adequate; otherwise record `not_launched` and pause or block.

Use this compact, runtime-owned record:

```yaml
runtime_target: claude_code_cli_session
requested:
  model_tier: small
  reasoning_effort: low
mapped_controls:
  model: <runtime-owned mapped alias or omitted>
  effort: <runtime-owned mapped value or omitted>
control_status:
  model_tier: mapped | recommendation_only | unavailable
  reasoning_effort: mapped | recommendation_only | unavailable
fallback_status: none | recommendation_only | unavailable
launch_result:
  child_session_id: <runtime-emitted identifier or optional session name when available>
  state: started | completed | not_launched | rejected
next_required_action: none | pause_for_review | block
```

This harness does not add a capability probe, mapping schema, prompt compiler, audit storage, or end-to-end scenario. Those remain separate backlog items.
