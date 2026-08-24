# Claude Code Compatibility

This plugin includes `.claude-plugin/plugin.json` and `skills/project-context/SKILL.md`, which matches Claude Code's plugin skill layout.

Use it in Claude Code during development from the repository root with:

```bash
claude --plugin-dir ./plugins/project-context
```

After loading the plugin, invoke the skill as:

```text
/project-context:project-context
```

The skill frontmatter intentionally uses only `name` and `description` so it remains valid for Codex and Claude Code. Keep compatibility notes in the body. Avoid Claude Code-only frontmatter such as `argument-hint`, `context`, `background`, and `hooks` unless the plugin deliberately becomes Claude-only.

When adapting for a standalone Claude project instead of a plugin, copy `skills/project-context/` to `.claude/skills/project-context/`. The command then becomes `/project-context`.
