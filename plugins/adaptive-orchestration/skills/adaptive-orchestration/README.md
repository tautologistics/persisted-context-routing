# adaptive-orchestration

A skill that decides how a task should be run: model tier, reasoning effort,
delegation, context budget, verification and escalation. It works with Claude
Code and Codex.

The skill is instructions only. It recommends a policy and prepares launches,
but what can actually be enforced depends on the runtime.

[SKILL.md](SKILL.md) holds the instructions the agent follows. This README is
for people.

## Install

From the repository root, in the Claude Code CLI:

```bash
claude plugin marketplace add .
claude plugin install project-context@persisted-context-routing
claude plugin install adaptive-orchestration@persisted-context-routing
```

The skill relies on
[project-context](../../../project-context/skills/project-context/README.md) for
saved project knowledge, so install both.

For Codex, use the marketplace manifest at `.agents/plugins/marketplace.json`.

## Use

To prepare a launch without creating a child task, in Claude Code:

```text
/adaptive-orchestration:adaptive-orchestration
Prepare, but do not dispatch, a launch for: <objective>.
Scope: <included area and non-goals>.
Require <verification>.
```

The result is an abstract profile, the status of each control, an approval
decision, a fallback and the next action. Creating a child is a separate step
that needs explicit authorization.

## How it is put together

- Shared policy uses only abstract model tiers (`small`, `standard`, `strong`,
  `frontier`) and reasoning efforts (`low`, `medium`, `high`).
- Model names, flags and other runtime specifics belong in
  [references/runtime-mappings/](references/runtime-mappings/). Refresh a mapping
  against your installed runtime before relying on it.
- The parent that creates a task is where model and effort are enforced. A task
  that has already started can usually only follow guidance and report what it
  could not apply.

## Reference guide

All paths are under [references/](references/).

| Topic | Files |
| --- | --- |
| Assessment | `policy.md`, `reassessment.md`, `examples.md`, `evaluation.md` |
| Project context | `project-context-handoff.md` |
| Runtime adaptation | `runtime-adapter-contract.md`, `provider-mapping.md`, `runtime-capability-probe.md`, `control-reconciliation.md` |
| Runtime mappings | `cross-agent-mapping-registry.md`, `runtime-mapping-schema.md`, `mapping-drift-checks.md`, `runtime-mappings/` |
| Launching | `launcher-surface.md`, `launch-contract.md`, `launch-approval-gates.md`, `launch-directive-fixtures.md`, `child-prompt-compiler.md`, `launch-result-record.md` |
| Delegation strategies | `parallel-context-scan-launch.md`, `implementation-plus-review-launch.md`, `human-gate-launch.md`, `parallel-gui-manual-handoff.md` |
| Verification | `end-to-end-launch-scenarios.md`, `codex-launch-verification.md`, `claude-code-launch-verification.md` |

## Checks

From the repository root:

```bash
npx -y @anthropic-ai/claude-code plugin validate .
```

```bash
node scripts/verify-launcher-surface.mjs
```

The other `scripts/verify-*.mjs` files check individual contracts.
