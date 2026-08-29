# Launch Next Handoff Rule

When the user says to "launch next", "launch the next task", "start next", "start the next session", "launch next prioritized task", or equivalent wording after a task is complete, that short request means the full handoff workflow:

1. Ensure the completed task's intended changes are committed.
2. Fast-forward merge the completed work into the real project `main`.
3. Push `main` to the configured remote.
4. Verify the real `main`, remote `main`, and relevant worktree are clean and point at the expected commit.
5. Identify the top prioritized next task from project context.
6. Start a new session/task for that next prioritized task with the required repository, branch/worktree, model, reasoning, prompt, and context instructions.

Agents should not ask the user to repeat the expanded handoff paragraph when the short wording is used. If a required merge, push, or launch step is blocked by permissions, conflicts, missing credentials, or missing runtime controls, stop and report the blocker precisely.
