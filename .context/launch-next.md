# Launch Next Handoff Rule

## Completion Before Handoff

When a task's explicit success criteria are met, its intended changes are
verified, and there is no open question, decision, blocker, or requested
follow-up, integrate it immediately unless the user says otherwise:

1. Commit the verified intended changes.
2. Fast-forward merge the completed work into the real project `main`.
3. Push `main` to the configured remote.
4. Verify the real `main`, remote `main`, and relevant worktree are clean and
   point at the expected commit.

This is task completion, not a step deferred until another task is launched.
An unresolved question, decision, conflict, failed check, missing credential,
or required runtime control means the task is not complete; report the precise
blocker rather than integrating speculatively.

## Launch Next Handoff Rule

When the user says to "launch next", "launch the next task", "start next", "start the next session", "launch next prioritized task", or equivalent wording after a task is complete, that short request means the full handoff workflow:

1. Confirm the completed task was integrated under **Completion Before Handoff**;
   if not, finish that integration first.
2. Reconcile real `main`, remote `main`, and current durable project context.
3. Identify the top prioritized next task from current project context.
4. Define clear, testable completion criteria before task creation: intended
   outcome, bounded scope and non-goals, required verification, durable-context
   update expectations, and any approval, escalation, or integration boundary.
5. Start a new session/task with the required repository, branch/worktree,
   model, reasoning, routed context, and explicit completion criteria.

Agents should not ask the user to repeat the expanded handoff paragraph when the short wording is used. If a required merge, push, or launch step is blocked by permissions, conflicts, missing credentials, or missing runtime controls, stop and report the blocker precisely.

## Step 6 Launch Mechanism By Runtime

"Start a new session/task" in step 6 resolves to a different concrete mechanism depending on which agent runtime is driving the handoff. Either runtime uses the same project context; only the dispatch surface differs. The prepared directive (repository, branch/worktree, model tier, reasoning effort, child prompt, routed context, verification, persistence) is identical regardless of mechanism.

- **Codex:** create a Codex task/worktree session directly through the Codex task-creation surface, setting `model` and `thinking` as pre-dispatch launch controls per the runtime-owned mapping. This is programmatic; no user click is required to create it.
- **Claude Code:** propose the task through the current session-creation surface (desktop suggested task / session-start tool); the user starts it. What can be set before start varies by surface: apply model and effort where the surface offers them, and record the rest as `recommendation_only` carried in the child prompt. A missing control alone is not a blocker. The runtime-owned Claude Code mapping is authoritative for which controls exist.

If the driving runtime is Claude Code and the session is non-interactive (no task-chip surface, e.g. an in-process subagent), that is a genuine missing-runtime-control blocker: hand off the full prepared directive and stop.
