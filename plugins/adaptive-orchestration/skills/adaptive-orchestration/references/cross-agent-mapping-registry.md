# Cross-Agent Mapping Registry

Use this reference when a parent launcher must route an existing
`launch_directive` to the appropriate runtime-owned mapping before any child
creation attempt. It selects a mapping source; it does not select an
`execution_profile`, probe capabilities, create a child, replace approval
gates, or record a launch result.

## Conceptual Operation

```text
adaptive-orchestration.resolve_runtime_mapping(runtime_agent_key, runtime_mapping_catalog) -> mapping_resolution
```

Inputs:

- `runtime_agent_key`: an opaque launcher-supplied key naming its agent
  environment; shared policy does not assign or interpret keys.
- `runtime_mapping_catalog`: runtime-owned entries that point at a mapping
  conforming to `runtime-mapping-schema.md`.

Output:

```yaml
mapping_resolution:
  resolution_status: mapped | recommendation_only
  runtime_mapping_ref: opaque runtime-owned mapping reference | omitted
  execution_profile: copied unchanged from the launch directive
  launch_controls: copied launch-control requests with mapped statuses, or all recommendation_only
  effective_launch: copied from the directive when mapped; safe no-dispatch fallback when recommendation_only
  rationale: concise provider-neutral explanation
```

## Resolution Rules

1. Resolve the opaque key only against the runtime-owned catalog. A matching
   entry is usable only when its referenced mapping passes the existing
   versioned mapping-schema conformance requirement. Before adapting that
   mapping, evaluate the selected mapping through `mapping-drift-checks.md`;
   a registry entry does not establish fresh runtime evidence.
2. Pass the existing `launch_directive` through the selected mapping together
   with fresh normalized capability evidence from `runtime-capability-probe.md`.
   The mapping, approval gate, and launch-result record retain their existing
   contracts and ownership boundaries.
3. Do not copy concrete runtime values, controls, identifiers, telemetry, or
   adapter behavior into this reference or shared policy.
4. An unregistered key, missing mapping, or unsupported mapping-schema version
   resolves to `recommendation_only`. Preserve the abstract
   `execution_profile` unchanged; mark model tier, reasoning effort, and
   delegation `recommendation_only`; set `effective_launch.may_launch: false`;
   and return `launch_state: not_launched` until a parent, user, or a
   runtime-owned adapter can establish an adequate authorized launch path.
   The resolver must not infer runtime controls, mapped enforcement, or
   dispatch authority from a key, prompt, prior result, or similarly named
   mapping.
5. The fallback is a truthful safe no-dispatch result, not approval by prompt.
   The parent applies the existing directive's consequence, ambiguity,
   verification, and approval policy to choose its existing `ask_user`,
   `pause_for_review`, or `block` next action.

## Ownership And Extension

The shared layer defines only the resolver and the safe unknown-runtime
fallback. Concrete catalog entries belong under `runtime-mappings/` or a
runtime-owned adapter package. Add a future environment by adding a conforming
runtime-owned mapping and its catalog entry; this extends resolution without
editing core policy, the execution-profile schema, capability-probe schema,
approval-gate contract, or launch-result-record contract.

`runtime-mappings/registry.md` is the repository's current catalog. A host or
adapter may supply an equivalent runtime-owned catalog elsewhere when it keeps
the same conformance and fallback rules.

## Offline Validation

`scripts/verify-cross-agent-mapping-registry.mjs` validates the shared resolver
and runtime-owned catalog without network calls or child dispatch. It rejects
missing or unknown mappings, concrete-runtime leakage in shared files,
unsupported mapping-schema conformance, unsafe unknown-runtime fallback, and
any mutation of the abstract execution profile.
