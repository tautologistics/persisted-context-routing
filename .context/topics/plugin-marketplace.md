# Plugin Marketplace

## Current Approach

- The repository is a marketplace for portable agent plugins.
- The marketplace and both plugins use the MIT License. Keep the copyright notice in the root `LICENSE` and credit Chris Winberry in the plugin manifests.
- Plugin source belongs under `plugins/<plugin-name>/`.
- The current `project-context` plugin source lives under `plugins/project-context/`.
- The adaptive orchestration plugin source lives under `plugins/adaptive-orchestration/`.
- Codex marketplace metadata lives in `.agents/plugins/marketplace.json`.
- Claude Code marketplace metadata lives in `.claude-plugin/marketplace.json`.
- Each plugin can carry its own `.codex-plugin/plugin.json` and `.claude-plugin/plugin.json` when it targets both environments.

## Compatibility Constraints

- Keep shared `SKILL.md` frontmatter portable. Use fields known to be accepted across target environments, such as `name` and `description`.
- Do not add experimental or environment-specific frontmatter to shared skill files unless validation confirms it is accepted.
- Claude Code auto-discovers skills from `skills/<name>/SKILL.md`.

## Validation Notes

- Validate Claude marketplace compatibility with `npx -y @anthropic-ai/claude-code plugin validate .` when plugin manifests or shared skill metadata change.
- Keep temporary validator dependencies and generated files outside the repository.

## Important History

- Source was intentionally moved to visible `plugins/project-context/` layout so the repository can be referenced as a marketplace.
- Local Claude CLI can accept a local marketplace path. Claude UI marketplace URL fields have historically required hosted Git input rather than absolute local filesystem paths.

## Related Context

- decisions.md
- goals.md
