# Persisted Context Routing

Marketplace repository for the `project-context` plugin.

## Layout

```text
.
|-- .agents/plugins/marketplace.json
|-- .claude-plugin/marketplace.json
`-- plugins/
    `-- project-context/
        |-- .codex-plugin/plugin.json
        |-- .claude-plugin/plugin.json
        `-- skills/project-context/SKILL.md
```

Both marketplace manifests point to `./plugins/project-context`.

## Claude Code

Add the local marketplace from the repository root:

```bash
claude plugin marketplace add .
claude plugin install project-context@persisted-context-routing
```

For local testing:

```bash
claude --plugin-dir ./plugins/project-context
```

After loading, invoke the skill with:

```text
/project-context:project-context
```

## Codex

Use `.agents/plugins/marketplace.json` as the repository marketplace manifest. The plugin source is `./plugins/project-context`.
