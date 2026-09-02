# Recent Material Changes

Record only recent changes that materially alter future reasoning. Fold stale entries into the relevant durable context and remove them from this file.

## Changes

- Initialized `.context/` for this marketplace repository.
- Added project-level bootstrap instructions in `AGENTS.md` and `CLAUDE.md`.
- Captured the planned adaptive orchestration skill as a sibling-skill direction.
- Defined a transport-independent `project-context` integration contract for adaptive orchestration.
- Defined the adaptive orchestration MVP and split implementation into launchable AO-001 through AO-007 tasks.
- Added adaptive orchestration reassessment and escalation rules while keeping enforcement runtime-specific.
- Added compact adaptive orchestration assessment examples for implementation, review, and ambiguous high-consequence planning while keeping persistence limited to durable synthesized updates.
- Added manual adaptive orchestration evaluation scenarios that cover the current example classes, failed-verification reassessment, and unsupported runtime capability fallback without provider-specific model names.
- Defined the portable adaptive orchestration runtime adapter contract for applying, emulating, approval-gating, or declining abstract `execution_profile` fields while preserving provider-neutral shared policy.
- Added the first runtime-owned adaptive orchestration mapping example under a separated runtime-mappings path, covering model tier, reasoning effort, delegation, approval, verification, and AO-008 fixture fallbacks without changing shared core policy.
- Added model switching and reasoning-effort application policy that keeps failed or unavailable switching from invalidating the abstract profile and records the closest available runtime behavior.
- Defined Claude Code launch-time enforcement paths for both CLI and UI-oriented dispatch. The CLI path uses documented pre-launch model and effort flags; the agent-view path uses documented dispatch defaults, while desktop task chips remain session-creation-only unless model or effort controls are directly observed in a target runtime.
- Expanded the launch-enforcement backlog to cover current-session model/effort observation, in-session switching or relaunch gates, Claude Code skill/subagent controls, Codex session/subagent controls, GUI/manual parallel handoff semantics, and parent-visible child identifiers.
- Added the shared AO-032 in-session control reconciliation contract. Running sessions must observe or ask about active model tier and reasoning effort before substantive work when stronger controls may be necessary; prompt-only guidance is not runtime enforcement, and unknown weaker states pause, relaunch, or block when inadequate for consequence, ambiguity, or verification.
- Added the Codex-owned AO-034 session/subagent/fork mapping. Codex current-session controls are treated as user or parent control-plane actions unless verified; hooks can expose the active model but not current reasoning effort; app-server and SDK metadata support thread/session/fork correlation; and `threadId` versus `clientThreadId` is recorded as ready versus queued identifier state.
- Clarified the launch-next handoff so either runtime shares one context: step 6 "start a new session/task" resolves to a Codex task/worktree session (programmatic, pre-dispatch model/thinking controls) or a Claude Code task chip (user-clicked, session-creation only, model/effort ride in the child prompt as recommendation_only). A non-interactive Claude Code session with no task-chip surface remains a real blocker.
- Added the AO-020 versioned runtime mapping schema (`references/runtime-mapping-schema.md`, version 1). Every runtime mapping now embeds a `# runtime-mapping-conformance` block declaring schema version, refresh metadata, exact abstract `model_tier`/`reasoning_effort` coverage, a fallback-rules pointer, and a host/account overrides flag; host/account differences go in separate override files that cannot rename abstract values or change fallback semantics. `scripts/verify-runtime-mapping-schema.mjs` validates both mappings offline and self-tests that a missing tier, missing effort, absent fallback rules, or absent refresh metadata each fail validation before launch.
