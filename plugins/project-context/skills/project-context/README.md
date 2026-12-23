# project-context

A skill that keeps durable project knowledge in Markdown, so agents in Claude
Code and Codex can pick up where earlier sessions left off.

The agent reads a small index, loads only the context files that could change
what it does, and after meaningful work writes back a synthesis, not a log.

[SKILL.md](SKILL.md) holds the instructions the agent follows. This README is
for people.

## Install

From the repository root, in the Claude Code CLI:

```bash
claude plugin marketplace add .
claude plugin install project-context@persisted-context-routing
```

To try it without installing:

```bash
claude --plugin-dir ./plugins/project-context
```

For Codex, use the marketplace manifest at `.agents/plugins/marketplace.json`.

## Use

In Claude Code, invoke the skill in your project:

```text
/project-context:project-context
```

If the project has no `.context/INDEX.md`, ask the skill to initialize project
context.

Installing the plugin does not make agents use it on every task. For that, merge
the matching file from [templates/bootstrap/](templates/bootstrap/) into your
project's `CLAUDE.md` or `AGENTS.md`. See
[references/bootstrap.md](references/bootstrap.md).

## What it creates

```text
.context/
|-- INDEX.md       routing index, read first
|-- goals.md
|-- current.md     current state, with detail in current/
|-- decisions.md
|-- tasks.md       task router, with detail in tasks/
`-- topics/        one file per subject, added as needed
```

A file that grows too large becomes a short hub that links to smaller files.

## Working with other skills

Other skills can use two conceptual operations: `resolve_context` returns the
minimum context for a task, and `persist_updates` saves durable results. These
describe behavior, not an API. The
[adaptive-orchestration](../../../adaptive-orchestration/skills/adaptive-orchestration/README.md)
skill uses them.

## Files

| Path | Contents |
| --- | --- |
| [SKILL.md](SKILL.md) | Skill instructions |
| [references/bootstrap.md](references/bootstrap.md) | Making a project use the skill in every session |
| [references/claude-code.md](references/claude-code.md) | Claude Code compatibility |
| [references/context-lifecycle.md](references/context-lifecycle.md) | What to persist, and how to split and compact files |
| [references/integration-contract.md](references/integration-contract.md) | The two operations other callers use |
| [templates/](templates/) | Starter files for `.context/` and the bootstrap files |
