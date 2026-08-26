# Current Tasks

Use this file for open, in-progress, blocked, and soon actionable context-level tasks.

## Open

### AO-007 - Add Minimal Assessment Examples

Description: Add compact examples that demonstrate the MVP producing different profiles for low, medium, and high-consequence tasks.

Acceptance criteria:
- Examples cover implementation, code review, and ambiguous or high-consequence work.
- Each example includes task_descriptor, context_manifest summary, execution_profile, and persistence behavior.
- Examples avoid raw transcript logging and provider-specific model names.

Verification:
- Check examples align with the policy schema from AO-002.
- Run `git diff --check`.

Dependencies: AO-002, AO-003, AO-004.

Files likely touched:
- `plugins/adaptive-orchestration/skills/adaptive-orchestration/references/examples.md`
- `plugins/adaptive-orchestration/skills/adaptive-orchestration/SKILL.md`

Estimated scope: Small, 2 files.

## Checkpoints

- After AO-001: review source layout before adding marketplace entries.
- After AO-002 and AO-003: confirm the MVP can produce an `execution_profile` from a task descriptor plus `project-context` manifest.
- After AO-007: review whether examples are sufficient to launch implementation sessions without extra planning.

## In Progress

- None currently.

## Blocked

- None currently.
