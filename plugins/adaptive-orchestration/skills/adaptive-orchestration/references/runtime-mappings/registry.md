# Runtime Mapping Catalog

This runtime-owned catalog associates launcher environment keys with existing
runtime mapping files. It is intentionally separate from shared policy; the
concrete runtime names and mapping locations below do not expand the portable
execution-profile or launch contracts.

```yaml
# runtime-mapping-catalog
entries:
  - runtime_agent_key: codex_task
    mapping_ref: codex-task-launch.md
    runtime_mapping_schema_version: 1
  - runtime_agent_key: claude_code_task
    mapping_ref: claude-code-task-launch.md
    runtime_mapping_schema_version: 1
```

Each entry must point to a mapping that satisfies
`../runtime-mapping-schema.md`; the declared version is a catalog assertion,
not a replacement for that mapping's own conformance block. A launcher first
obtains a fresh capability result, then resolves this catalog through
`../cross-agent-mapping-registry.md`, and finally applies the selected mapping
under the existing launch-contract and approval-gate rules.

To add an environment, create its runtime-owned mapping with a valid
`# runtime-mapping-conformance` block and add one entry here (or in an
equivalent runtime-owned adapter catalog). Do not add provider controls or
runtime identifiers to shared policy. A missing entry or unsupported version
uses the resolver's recommendation-only, no-dispatch fallback.
