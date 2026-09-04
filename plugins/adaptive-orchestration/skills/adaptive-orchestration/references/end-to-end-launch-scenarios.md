# End-To-End Launch Scenarios

Use these scenarios to verify the complete parent-side launch path without
creating a child. They compose the existing fixture, registry, mapping-schema,
mapping-drift, capability-probe, approval-gate, prompt-compiler, and
launch-result-record contracts; they do not add an adapter API or a second
launch policy.

## Execution Boundary

The offline scenarios prepare and validate a normalized launch result only.
They make no network call, create no task, queue no setup, and do not prepare a
manual dispatch. A real child dispatch is a separate, explicit parent action:
it requires fresh runtime evidence, a selected conforming mapping, an adequate
fallback, and `approval_gate.may_create_child: true`. The low-side-effect live
observation procedures remain runtime-owned in the Codex and Claude Code
mappings.

## Scenario Matrix

| Scenario | Runtime route | Profile and control outcome | Expected result |
| --- | --- | --- | --- |
| `small-mapped-codex` | selected Codex mapping | `small` / `low`; model and effort `mapped` | dry-run `created`; no automatic dispatch |
| `standard-mapped-claude-code` | selected Claude Code mapping | `standard` / `medium`; model and effort `mapped` | dry-run `created`; no automatic dispatch |
| `strong-recommendation-only` | selected Claude Code mapping without separate review support | `strong` / `high`; delegation `recommendation_only` | dry-run `created`; explicit inline-review pause |
| `frontier-approval-required` | selected Codex mapping | `frontier` / `high`; frontier and human gate `approval_required` | `not_launched`; request approval |
| `unavailable-control-safe-stop` | selected Claude Code mapping with an unavailable required effort control | `strong` / `high`; effort `unavailable` | `not_launched`; pause or block, never weaker automatic dispatch |

Every scenario compiles the portable prompt in this order: Objective, Scope,
Routed context boundary, Selected execution profile, Verification, Escalation,
Durable persistence, and Launch controls. The prompt uses only abstract values.
Concrete model aliases, flags, UI labels, and task-creation fields stay in the
selected runtime-owned mapping and are never copied into this reference or the
shared scenario result.

## Required Composition

For each scenario, the parent must:

1. Start with the matching profile in `launch-directive-fixtures.md` and keep
   it unchanged through mapping and fallback.
2. Resolve the runtime through `cross-agent-mapping-registry.md`, confirm
   `runtime-mapping-schema.md` conformance, evaluate
   `mapping-drift-checks.md`, and use fresh normalized facts from
   `runtime-capability-probe.md`.
3. Compile the complete abstract child prompt through
   `child-prompt-compiler.md`; missing sections are a prelaunch failure.
4. Evaluate `launch-approval-gates.md` before a child can be created, queued,
   or manually dispatched.
5. Project the dry-run outcome through `launch-result-record.md`, including
   control statuses and a truthful `created` or `not_launched` state.

`scripts/verify-end-to-end-launch-scenarios.mjs` is the focused offline check.
It includes negative fixtures for automatic dispatch without authorization,
missing prompt sections, concrete-runtime leakage in shared policy, absent
result/control fields, and an unsafe frontier fallback.
