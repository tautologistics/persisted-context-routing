# Mapping Drift Checks

Use this reference after resolving a runtime-owned mapping and before adapting a
launch directive through it. It evaluates whether the selected mapping's
refresh metadata is still sufficient for this launch; it does not discover
runtime controls, alter the abstract execution profile, replace the capability
probe, or change mapping-schema conformance.

## Conceptual Operation

```text
adaptive-orchestration.evaluate_mapping_freshness(runtime_mapping, launch_context) -> mapping_freshness_result
```

`runtime_mapping` is the runtime-owned file selected through
`cross-agent-mapping-registry.md`. `launch_context` carries only the abstract
task consequence, ambiguity, verification policy, and requested profile. It
does not carry concrete aliases, flags, UI controls, credentials, telemetry, or
raw documentation output.

## Result Shape

```yaml
mapping_freshness_result:
  status: fresh | stale | missing | unknown
  source_references: present | missing | not_evaluated
  checked_mapping_ref: opaque runtime-owned mapping reference
  safe_control_mode: mapped | recommendation_only | pause_for_review | block
  next_required_action: none | ask_user | pause_for_review | block
  rationale: concise provider-neutral explanation
```

The runtime-owned conformance block supplies `last_refreshed`, source
references, and `drift_review`. The offline check treats a date older than its
published freshness window, or one invalidated by the mapping's own review
conditions, as `stale`. Absent metadata or source references is `missing`;
metadata that cannot be interpreted safely is `unknown`.

## Evaluation And Fallback

1. Run the existing versioned mapping-schema validation first. A schema failure
   remains a no-launch validation failure; this check does not weaken or
   duplicate it.
2. Evaluate source references and refresh metadata only for the selected
   runtime-owned mapping. A passing shared-policy or registry check does not
   make a mapping fresh.
3. `fresh` evidence may support mapped enforcement only when the existing
   capability probe is also fresh and supports the requested control.
4. `stale`, `missing`, or `unknown` freshness must never be reported as mapped
   enforcement. For low-risk work, recommendation-only guidance is permitted
   only when the existing fallback is adequate. For high-risk work, including
   frontier, high-consequence, high-ambiguity, irreversible, public,
   credentialed, or destructive launches, pause_for_review or block; do not
   create the child under inferred controls.
5. A refreshed mapping still needs the existing approval gate. Freshness is
   evidence quality, not a grant or dispatch authorization.

Concrete refresh steps—such as which installed-runtime help, API schema, UI
surface, or vendor documentation to re-check—belong beside the corresponding
runtime mapping. Update that mapping's `last_refreshed`, source references,
and drift review only after those runtime-owned checks complete.

## Contract Boundaries

- `runtime-mapping-schema.md` validates structural conformance. Mapping drift
  checks add selected-mapping freshness. This result does not change the mapping-schema
  version or general shared-policy validation.
- `runtime-capability-probe.md` determines whether controls are supported for a
  target and session. Mapping freshness does not upgrade stale or unknown probe
  evidence.
- `launch-contract.md` applies this result before a runtime mapping adapts a
  directive, and `launch-approval-gates.md` still decides whether a child may
  be created.
- `cross-agent-mapping-registry.md` selects the runtime-owned mapping but does
  not infer its current freshness from a registry entry.

## Offline Validation

`scripts/verify-mapping-drift-checks.mjs` makes no network calls and dispatches
no child. It checks source references and stale refresh metadata for the two
runtime-owned mappings, keeps the shared reference provider-neutral, confirms
that each mapping records its own refresh procedure, and runs negative
self-tests for stale metadata, missing source references, unsupported or
unknown freshness, and an unsafe high-risk fallback.
