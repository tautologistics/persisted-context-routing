# Launch Next Handoff Rule

When the user says to "launch next", "launch the next task", "start next", "start the next session", "launch next prioritized task", or equivalent wording after a task is complete, that short request means the full handoff workflow:

1. Ensure the completed task's intended changes are committed.
2. Fast-forward merge the completed work into the real project `main`.
3. Push `main` to the configured remote.
4. Verify the real `main`, remote `main`, and relevant worktree are clean and point at the expected commit.
5. Identify the top prioritized next task from project context.
6. Start a new session/task for that next prioritized task with the required repository, branch/worktree, model, reasoning, prompt, and context instructions.

Agents should not ask the user to repeat the expanded handoff paragraph when the short wording is used. If a required merge, push, or launch step is blocked by permissions, conflicts, missing credentials, or missing runtime controls, stop and report the blocker precisely.

## Step 6 Launch Mechanism By Runtime

"Start a new session/task" in step 6 resolves to a different concrete mechanism depending on which agent runtime is driving the handoff. Either runtime uses the same project context; only the dispatch surface differs. The prepared directive (repository, branch/worktree, model tier, reasoning effort, child prompt, routed context, verification, persistence) is identical regardless of mechanism.

- **Codex:** create a Codex task/worktree session directly through the Codex task-creation surface, setting `model` and `thinking` as pre-dispatch launch controls per the runtime-owned mapping. This is programmatic; no user click is required to create it.
- **Claude Code:** create a task chip (`spawn_task`). The user clicks it to start a new session in a fresh worktree. Task chips are session-creation UI only: they do not expose per-chip model or reasoning-effort fields, so the requested tier and effort travel in the child prompt as `recommendation_only` guidance rather than as enforced launch controls. Do not report this as a blocker; the task chip is the expected Claude Code mechanism.

If the driving runtime is Claude Code and the session is non-interactive (no task-chip surface, e.g. an in-process subagent), that is a genuine missing-runtime-control blocker: hand off the full prepared directive and stop.
