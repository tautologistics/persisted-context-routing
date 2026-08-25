# Current Tasks

Use this file for open, in-progress, blocked, and soon actionable context-level tasks.

## Open

### AO-001 - Scaffold Adaptive Orchestration Plugin Source

Description: Create the visible sibling plugin source layout for adaptive orchestration without marketplace entries yet.

Acceptance criteria:
- `plugins/adaptive-orchestration/` exists with portable Codex and Claude plugin metadata where appropriate.
- `skills/adaptive-orchestration/SKILL.md` exists with shared frontmatter limited to `name` and `description`.
- The skill body states that adaptive orchestration owns execution policy and calls `project-context` for durable context.

Verification:
- Run JSON parsing for any new plugin manifests.
- Check shared `SKILL.md` frontmatter stays portable.
- Run `git diff --check`.

Dependencies: None.

Files likely touched:
- `plugins/adaptive-orchestration/.codex-plugin/plugin.json`
- `plugins/adaptive-orchestration/.claude-plugin/plugin.json`
- `plugins/adaptive-orchestration/skills/adaptive-orchestration/SKILL.md`

Estimated scope: Small, 3 files.

### AO-002 - Define Execution Profile Policy

Description: Add focused policy references for task assessment dimensions and the abstract `execution_profile` schema.

Acceptance criteria:
- Policy defines task_class, complexity, consequence, ambiguity, model_tier, reasoning_effort, delegation, context_policy, verification_policy, escalation_policy, and persistence_policy.
- Policy uses abstract model tiers only: small, standard, strong, frontier.
- The skill routes to the policy reference when assessment or model/reasoning selection is needed.

Verification:
- Check references from `SKILL.md` to policy files resolve.
- Run `git diff --check`.

Dependencies: AO-001.

Files likely touched:
- `plugins/adaptive-orchestration/skills/adaptive-orchestration/SKILL.md`
- `plugins/adaptive-orchestration/skills/adaptive-orchestration/references/policy.md`

Estimated scope: Small, 2 files.

### AO-003 - Define Project-Context Handoff In Adaptive Orchestration

Description: Document how adaptive orchestration consumes `project-context.resolve_context` and returns durable updates through `project-context.persist_updates`.

Acceptance criteria:
- The adaptive orchestration skill has a concrete pre-assessment step for resolving minimal context.
- The handoff doc states that `.context/` file topology is not part of the orchestration contract.
- The persistence step keeps only durable findings, decisions, issues, actions, non-goals, current-state changes, and open questions.

Verification:
- Cross-check with `plugins/project-context/skills/project-context/references/integration-contract.md`.
- Run `git diff --check`.

Dependencies: AO-001.

Files likely touched:
- `plugins/adaptive-orchestration/skills/adaptive-orchestration/SKILL.md`
- `plugins/adaptive-orchestration/skills/adaptive-orchestration/references/project-context-handoff.md`

Estimated scope: Small, 2 files.

### AO-004 - Add Reassessment And Escalation Rules

Description: Add rules for when orchestration should adjust the execution profile or stop for human input.

Acceptance criteria:
- Reassessment triggers include failed verification, changed scope, new high-consequence evidence, context contradiction, and user correction.
- Escalation outcomes include ask_clarifying_question, request_approval, pause_for_review, and block.
- The rules preserve the boundary that orchestration recommends policy while runtime capabilities determine enforcement.

Verification:
- Check references from `SKILL.md` resolve.
- Run `git diff --check`.

Dependencies: AO-002.

Files likely touched:
- `plugins/adaptive-orchestration/skills/adaptive-orchestration/references/reassessment.md`
- `plugins/adaptive-orchestration/skills/adaptive-orchestration/SKILL.md`

Estimated scope: Small, 2 files.

### AO-005 - Add Provider Mapping Placeholder

Description: Add an optional adapter reference for provider/runtime mappings without putting exact model names in core policy.

Acceptance criteria:
- Provider mapping reference explains where exact model names or runtime flags may be configured.
- Core `SKILL.md` and policy references continue to use abstract tiers.
- The reference explicitly says missing runtime support should degrade to guidance, not failure.

Verification:
- Search the shared skill core for hard-coded provider model names.
- Run `git diff --check`.

Dependencies: AO-002.

Files likely touched:
- `plugins/adaptive-orchestration/skills/adaptive-orchestration/references/provider-mapping.md`

Estimated scope: XS, 1 file.

### AO-006 - Add Marketplace Entries And Validate

Description: Add adaptive orchestration to Codex and Claude Code marketplace manifests after source layout exists.

Acceptance criteria:
- `.agents/plugins/marketplace.json` includes adaptive orchestration pointing to `./plugins/adaptive-orchestration`.
- `.claude-plugin/marketplace.json` includes adaptive orchestration pointing to `./plugins/adaptive-orchestration`.
- Existing `project-context` marketplace entries remain unchanged except for formatting if validators require it.

Verification:
- Parse all changed JSON manifests.
- Run Claude marketplace validation if available and appropriate for manifest/shared metadata changes.
- Run `git diff --check`.

Dependencies: AO-001.

Files likely touched:
- `.agents/plugins/marketplace.json`
- `.claude-plugin/marketplace.json`
- `README.md`

Estimated scope: Small, 2-3 files.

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
- After AO-006: validate marketplace compatibility for both Codex and Claude Code.
- After AO-007: review whether examples are sufficient to launch implementation sessions without extra planning.

## In Progress

- None currently.

## Blocked

- None currently.
