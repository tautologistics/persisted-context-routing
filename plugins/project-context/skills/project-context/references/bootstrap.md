# Bootstrap Guidance

Use this reference when installing project-context behavior into a repository or advising how to keep context management active across agent sessions.

## Purpose

Plugin skills are available after installation, but agents still need a startup reminder to use project context consistently. A project bootstrap file provides that reminder without loading the whole `.context/` directory.

## Recommended Scope

Prefer project-level bootstrap files:

- `AGENTS.md` for Codex and other AGENTS-aware tools.
- `CLAUDE.md` for Claude Code.

Do not write global bootstrap files such as `~/.claude/CLAUDE.md` or a global AGENTS equivalent unless the user explicitly asks for cross-project behavior. Global bootstrap changes affect unrelated repositories.

## Install Procedure

1. Confirm the project has or should have `.context/INDEX.md`.
2. Copy the relevant template from `templates/bootstrap/` into the project root.
3. If the project already has `AGENTS.md` or `CLAUDE.md`, merge the `Project Context` section into the existing file instead of replacing unrelated instructions.
4. Keep the bootstrap short. It should route agents into `.context/INDEX.md` and this skill; it should not duplicate the whole skill.
5. Re-read the target bootstrap file before editing if there may be concurrent user or agent changes.

## Upgrade Check

The skill cannot assume its body ran just because a plugin was installed or updated. Treat bootstrap detection as an invocation-time check:

1. When this skill is manually invoked or otherwise selected in a project, inspect project `AGENTS.md` and `CLAUDE.md` if they exist.
2. Consider current bootstrap present only when the file explicitly tells agents to use the `project-context` skill or plugin skill before substantive work and to read `.context/INDEX.md` for routing.
3. Treat generic context-routing instructions as stale when they mention `.context/INDEX.md` but do not mention `project-context`. Do not classify those files as already upgraded.
4. If bootstrap is absent or stale, tell the user that this upgrade requires manual invocation once, then merge or offer to merge the matching template into the project-level file according to the user's current edit permissions.
5. If both files exist, prefer updating both so Codex and Claude Code behave consistently.
6. If neither file exists, offer to create the file that matches the current agent environment, and mention the other template when cross-agent compatibility is desired.

## Bootstrap Behavior

The bootstrap should tell agents to:

- Use the `project-context` skill when `.context/INDEX.md` exists.
- Read `.context/INDEX.md` before substantive project work.
- Load only the context files relevant to the current task.
- Update durable context after meaningful work when future agents would benefit.
- Keep top-level context files as hubs and split growing sections into breakout files.

## What Not To Do

- Do not import all `.context/` files from `CLAUDE.md` with `@path` imports. That defeats progressive disclosure.
- Do not make context updates for trivial one-off work.
- Do not overwrite existing project bootstrap instructions.
- Do not make global behavior changes without explicit user approval.
