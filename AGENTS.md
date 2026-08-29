# Project Instructions

## Launch Next Task Requests

When the user says to "launch next", "launch the next task", "start next", "start the next session", "launch next prioritized task", or equivalent wording after a task is complete, treat that as this full workflow:

1. Make sure the current task's intended changes are committed.
2. Fast-forward merge the completed work into the real project `main`.
3. Push `main` to the configured remote.
4. Verify the real `main`, remote `main`, and relevant worktree are clean and point at the expected commit.
5. Identify the top prioritized next task from project context.
6. Start a new session/task for that next prioritized task with the required repository, branch/worktree, model, reasoning, prompt, and context instructions.

Do not make the user repeat this expanded handoff request when they use the short wording above.

## Project Context

When `.context/INDEX.md` exists, use the `project-context` skill before substantive project work.

At task start:

1. Read `.context/INDEX.md`.
2. Use the index to choose the smallest sufficient set of context files.
3. Load additional context only when the selected files expose a concrete dependency.

After meaningful work:

1. Update durable project context when another competent agent would make a materially better future decision if it knew the result.
2. Keep context synthesized; do not turn context files into chronological logs.
3. Keep top-level context files as hubs when they grow, and split independently useful sections into breakout files.

Do not load every `.context/` file speculatively.
