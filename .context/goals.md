# Goals

## Current Goals

- Maintain a visible, conventional marketplace repository for portable agent skills that work in both Codex and Claude Code.
- Keep `project-context` focused on durable Markdown project memory, `.context/INDEX.md`-first routing, synthesized updates, and progressive context disclosure.
- Prepare for a sibling adaptive orchestration skill that manages execution policy for model tier, reasoning effort, delegation, context isolation, escalation, and verification.
- Keep shared skill behavior portable across agent environments by avoiding provider-specific assumptions in the core skill instructions.

## Success Criteria

- Plugin source remains in visible `plugins/<plugin-name>/` directories.
- Codex and Claude marketplace manifests point at the correct plugin source directories.
- Skill frontmatter stays portable: only fields accepted across the target environments should be used in shared `SKILL.md` files.
- Runtime policy concerns and durable knowledge-persistence concerns remain separate unless a narrow integration contract is deliberately added.

## Non-Goals

- Do not hide plugin source under generated build directories.
- Do not make `project-context` responsible for choosing model tiers, reasoning effort, or subagent topology.
- Do not hard-code vendor-specific model names into portable orchestration policy.
- Do not replace source control, issue trackers, or detailed historical audit logs with `.context/`.

## Pivots

- None currently.
