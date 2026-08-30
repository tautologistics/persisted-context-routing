# Codex Launch Verification Harness

Use this focused AO-016 harness after changing the Codex parent-side launch mapping. It verifies the narrow AO-015 claim: mapped model and thinking values are task-creation metadata in the same parent dispatch request, rather than recommendations embedded only in the child prompt.

## Safe, Repeatable Source Check

From the repository root, run:

```sh
node scripts/verify-codex-launch-adapter.mjs
```

The check does not create a task or modify the repository. It fails when the Codex mapping no longer:

- obtains mapped model and thinking values from a prepared directive before dispatch;
- sends both values in the same task-creation request with `child_task_prompt`;
- keeps concrete values out of the child prompt;
- records either a ready child ID or queued client ID; or
- distinguishes unavailable, recommendation-only, rejected, and not-launched fallback outcomes.

It also scans the portable shared core for runtime-owned launch tokens. Concrete values remain confined to the Codex mapping.

For AO-034 session, subagent, fork, current-control observation, and GUI/app-server/SDK mapping changes, run:

```sh
node scripts/verify-codex-session-subagent-controls.mjs
```

This source check verifies that the Codex-owned mapping covers current-session `/model`, `/reasoning`, and `/status` semantics; hook model visibility and reasoning-effort absence; app-server `thread.sessionId` and fork correlation; parent-created task and follow-up controls; SDK thread creation; subagent inheritance; fork and queued-handle identifier behavior; AO-032 pause/relaunch fallback; and shared-core leakage boundaries.

## Optional Live Dispatch Observation

Run this only when a parent is authorized to create a small, no-side-effect child task. Start from the low-risk `codex-small-task-creation` fixture in `launch-directive-fixtures.md`; its objective must remain read-only or documentation-only.

1. Prepare the directive and run its prelaunch checks.
2. In the parent task-creation call, send the directive's mapped `model` and `thinking` values as controls alongside the abstract `child_task_prompt`.
3. Record the returned `threadId` as `created`, or `clientThreadId` as `queued`. A queued client ID is not proof that the child is ready.
4. If either launch control is unavailable or rejected, do not claim prompt guidance applied it. Keep the abstract profile, record `unavailable` or `recommendation_only`, and continue only if the fixture's low-risk fallback is adequate; otherwise record `not_launched` and pause or block.

Use this compact, runtime-owned record; omit the identifier if no live dispatch was authorized:

```yaml
runtime_target: codex_task_creation
requested:
  model_tier: small
  reasoning_effort: low
mapped_controls:
  model: <runtime-owned mapped value or omitted>
  thinking: <runtime-owned mapped value or omitted>
control_status:
  model_tier: mapped | recommendation_only | unavailable
  reasoning_effort: mapped | recommendation_only | unavailable
fallback_status: none | recommendation_only | unavailable
launch_result:
  child_task_id: <threadId or clientThreadId when created>
  state: created | queued | not_launched | rejected
next_required_action: none | pause_for_review | block
```

This harness does not broaden into capability probing, mapping schemas, audit storage, or cross-runtime scenarios. Those remain separate backlog work.
