# Persisted Context Routing

Marketplace repository for portable agent plugins.

## Layout

```text
.
|-- .agents/plugins/marketplace.json
|-- .claude-plugin/marketplace.json
`-- plugins/
    |-- adaptive-orchestration/
    |   |-- .codex-plugin/plugin.json
    |   |-- .claude-plugin/plugin.json
    |   `-- skills/adaptive-orchestration/SKILL.md
    `-- project-context/
        |-- .codex-plugin/plugin.json
        |-- .claude-plugin/plugin.json
        `-- skills/project-context/SKILL.md
```

Both marketplace manifests point to `./plugins/project-context` and `./plugins/adaptive-orchestration`.

## Claude Code

Add the local marketplace from the repository root in the Claude Code CLI:

```bash
claude plugin marketplace add .
claude plugin install project-context@persisted-context-routing
claude plugin install adaptive-orchestration@persisted-context-routing
```

The Claude UI marketplace URL field does not accept absolute local filesystem paths such as `/Users/chris/projects/persisted-context-routing/`. For that field, publish this repository to a git host and enter the GitHub `owner/repo` shorthand or the hosted git URL.

For this repository, use:

```text
ssh://git@192.168.8.207:30009/mfpudge/persisted-context-routing.git
```

For local testing:

```bash
claude --plugin-dir ./plugins/project-context
```

After loading, invoke the skill with:

```text
/project-context:project-context
```

To prepare an adaptive launch without creating a child, invoke:

```text
/adaptive-orchestration:adaptive-orchestration
Prepare, but do not dispatch, a launch for: <objective>.
```

The packaged launcher flow returns an abstract profile, control statuses,
approval decision, fallback, and next action. Child creation remains a separate,
explicitly authorized runtime-owned action.

Validate marketplace metadata and the packaged launcher flow from the repository
root:

```bash
npx -y @anthropic-ai/claude-code plugin validate .
node scripts/verify-launcher-surface.mjs
```

## Project Bootstrap

To make context management follow every substantive task in a project, merge the relevant template into that project's startup instructions:

```text
plugins/project-context/skills/project-context/templates/bootstrap/AGENTS.md
plugins/project-context/skills/project-context/templates/bootstrap/CLAUDE.md
```

Use project-level bootstrap files by default. Global `CLAUDE.md` or global AGENTS-style changes should be opt-in because they affect unrelated repositories.

This bootstrap check is not automatic on plugin install or update. Invoke the skill once in a project so it can inspect `AGENTS.md` and `CLAUDE.md`, then merge missing or stale project-level bootstrap guidance. Older files that only say to read `.context/INDEX.md` should be upgraded to explicitly reference the `project-context` skill.

## Codex

Use `.agents/plugins/marketplace.json` as the repository marketplace manifest. Plugin sources are under `./plugins/`.

After enabling `adaptive-orchestration` through the active Codex marketplace
surface, ask it to prepare a launch directive for a bounded task and explicitly
state that it must not create a child. Runtime-specific creation controls remain
separately authorized and documented in the plugin's runtime mappings.

## License

Created by Chris Winberry. Released under the [MIT License](LICENSE).
