# Versioned Runtime Mapping Schema

Use this reference when writing or validating a runtime-owned model and reasoning-effort mapping such as `runtime-mappings/codex-task-launch.md` or `runtime-mappings/claude-code-task-launch.md`.

The schema is provider-neutral. It defines the validation rules that every runtime mapping must satisfy so that Codex, Claude Code, and future runtimes share one conformance contract without sharing concrete model names, CLI flags, thinking or effort values, task-chip labels, endpoints, or account settings. Those concrete values stay in the runtime-owned mapping files and in host- or account-specific override files.

This schema does not launch anything, does not select a profile, and does not replace `launch-contract.md`, `runtime-capability-probe.md`, or `runtime-adapter-contract.md`. It only checks that a mapping file is complete enough to be used as a launch-control source.

## Schema Version

```text
runtime_mapping_schema_version: 1
```

- The current supported version is `1`.
- A mapping file must declare exactly one integer `runtime_mapping_schema_version` and it must be a supported version.
- Increment the version only when a required field is added, removed, renamed, or given new semantics. Additive, backward-compatible clarifications do not change the version.
- A validator rejects a mapping whose declared version is not in its supported set rather than guessing intent.

## Conformance Block

Every conforming runtime mapping file must embed one fenced block whose first line is the marker `# runtime-mapping-conformance`. The block is the machine-checkable surface; the surrounding prose and tables remain the human-facing detail.

```yaml
# runtime-mapping-conformance
runtime_mapping_schema_version: 1
refresh_metadata:
  last_refreshed: 2026-08-30
  sources:
    - <provider-neutral description of a documentation or runtime-schema source>
  drift_review: <what makes this mapping stale and must be re-checked before launch>
model_tier_coverage: [small, standard, strong, frontier]
reasoning_effort_coverage: [low, medium, high]
fallback_rules: <pointer to the section(s) in this file that define unavailable, approval-required, rejected, and stale-evidence behavior>
host_account_overrides: supported
```

### Required Fields

| Field | Rule |
| --- | --- |
| `runtime_mapping_schema_version` | Single integer; must be a supported schema version. |
| `refresh_metadata.last_refreshed` | ISO `YYYY-MM-DD` date the mapping was last checked against its runtime. |
| `refresh_metadata.sources` | At least one entry naming the documentation or runtime schema the mapping was checked against. Entries are provider-neutral descriptions, not URLs to a single vendor page. |
| `refresh_metadata.drift_review` | One line stating what invalidates the mapping (new model aliases, changed effort levels, changed launch controls) and that it must be re-verified before a version-sensitive launch. |
| `model_tier_coverage` | Must list exactly the four abstract tiers `small`, `standard`, `strong`, `frontier`. Missing any tier fails validation. Extra tokens fail validation. |
| `reasoning_effort_coverage` | Must list exactly the three abstract efforts `low`, `medium`, `high`. Missing any effort fails validation. Extra tokens fail validation. Runtime-only refinements such as higher effort names are documented in prose, not added here. |
| `fallback_rules` | Non-empty pointer to the section(s) in the same file that define behavior when a requested control is unavailable, approval-required, or rejected, and when probe evidence is stale, missing, or unknown. A mapping with no fallback section fails validation. |
| `host_account_overrides` | `supported` or `not_supported`. Declares whether the mapping accepts host- or account-specific override files (see Override Rules). |

### Coverage Semantics

`model_tier_coverage` and `reasoning_effort_coverage` assert that the mapping file defines a concrete launch value (or an explicit `approval_required` / `unavailable` status) for every abstract value. The validator checks the abstract coverage list here; it does not read or move the concrete values, which stay in the mapping's own launch-control table.

If a runtime genuinely cannot serve an abstract tier or effort, the mapping still lists it in the coverage array and documents the `approval_required` or `unavailable` status plus the fallback in prose. Omitting the entry is a validation failure, not a way to express "unsupported".

## Fallback Rules Requirement

A conforming mapping must define, in prose the `fallback_rules` pointer resolves to:

- what happens when a requested model tier or reasoning effort has no usable launch control (`recommendation_only` only when the available runtime is adequate for the task's consequence, ambiguity, and verification policy; otherwise `pause_for_review` or `block`);
- that the abstract `execution_profile` is preserved unchanged when a control cannot be mapped;
- that a pending account, project, or side-effect gate is `approval_required`, not a prompt-based fallback;
- that a rejected launch value is recorded as `rejected` and never repaired by asking a running child to switch itself;
- that stale, missing, or unknown capability-probe evidence cannot be reported as mapped enforcement.

"Missing required mappings fail validation before launch": a launcher must run schema validation against the selected runtime mapping before it creates a child task or session, and must not dispatch when validation fails.

## Override Rules

Host- or account-specific differences (a host that lacks the frontier model, an account limited to lower effort, a renamed alias) are expressed as override files, never as edits to shared policy.

When `host_account_overrides: supported`, an override file may:

- replace the concrete runtime value or launch status for one or more abstract tier or effort entries;
- narrow `frontier` to `approval_required` or `unavailable` for a restricted account;
- pin a runtime-only effort refinement for a specific model.

An override file must not:

- add, remove, or rename an abstract tier or effort;
- change `fallback_rules` semantics or the preservation of the abstract `execution_profile`;
- change `runtime_mapping_schema_version`;
- move concrete values into `SKILL.md`, `references/policy.md`, `references/reassessment.md`, or `references/project-context-handoff.md`.

An override file carries its own conformance block with the same required fields and its own `refresh_metadata`. A validator checks an override the same way it checks a base mapping, then treats the override's concrete values as the effective launch values for that host or account.

## Provider Neutrality

This schema reference and its validator contain no concrete model names, CLI flags, thinking or effort values beyond the abstract `low | medium | high`, task-chip labels, endpoints, or account settings. A change that would require naming one of those belongs in a runtime-owned mapping or an override file.

## Offline Validation

`scripts/verify-runtime-mapping-schema.mjs` is the offline checker. It performs no network calls and dispatches no task. It:

1. extracts the `# runtime-mapping-conformance` block from each runtime mapping file and fails if the block is absent;
2. validates every required field against the rules above;
3. confirms `model_tier_coverage` is exactly the four abstract tiers and `reasoning_effort_coverage` is exactly the three abstract efforts;
4. confirms `fallback_rules` and `refresh_metadata` are present and non-empty;
5. confirms this schema reference stays provider-neutral;
6. runs negative self-test fixtures proving that a missing tier, a missing effort, absent fallback rules, or absent refresh metadata each fail validation.

Exit code `0` means every checked mapping conforms and every negative fixture was correctly rejected. Exit code `1` lists the specific conformance failures.
