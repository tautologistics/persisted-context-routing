# Project Instructions

## Task Completion And Integration

When a task's stated success criteria are met, its intended changes are
verified, and no open question, decision, blocker, or requested follow-up
remains, complete its integration immediately unless the user instructs
otherwise:

1. Commit the verified intended changes.
2. Fast-forward merge the completed work into the real project `main`.
3. Push `main` to the configured remote.
4. Verify the real `main`, remote `main`, and relevant worktree are clean and
   point at the expected commit.

Do not defer this integration until a later “launch next” request. If an open
question, decision, conflict, failed verification, missing credential, or
runtime-control blocker remains, do not treat the task as complete; report it
precisely instead.

## Launch Next Task Requests

When the user says to "launch next", "launch the next task", "start next", "start the next session", "launch next prioritized task", or equivalent wording after a task is complete, treat that as this full workflow:

1. Confirm the prior task is already integrated under the task-completion rule;
   if it is not, finish that integration before launching anything new.
2. Reconcile the real and remote `main` state and current durable project
   context.
3. Identify the top prioritized next task from project context.
4. Define clear, testable success criteria before creating the task: intended
   outcome, bounded scope and non-goals, required verification, durable-context
   update expectations, and any approval, escalation, or integration boundary.
5. Start a new session/task with the required repository, branch/worktree,
   model, reasoning, routed context, and those explicit completion criteria.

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
