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
