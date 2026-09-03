# Parallel Context Scan Launch Strategy

Use this reference when a parent launcher maps `delegation: parallel_context_scan` into child work. It defines a narrow provider-neutral strategy: split only independent, read-only context scans, then make the parent reconcile their outputs. It does not add a general multi-agent API, transcript store, telemetry surface, or write-capable child role.

Runtime-owned mappings choose concrete dispatch, identifiers, and progress mechanics. Shared policy consumes only bounded child scopes, normalized launch decisions, collected findings, and reconciliation state.

## Conceptual Operation

```text
adaptive-orchestration.prepare_parallel_context_scan(launch_directive, child_scopes, capability_probe_result) -> parallel_context_scan_plan
```

Inputs are one `launch_directive` whose abstract delegation request is `parallel_context_scan`, proposed narrow scan scopes resolved from durable context or explicit task anchors, and a fresh normalized capability probe.

## Eligibility And Plan Shape

A child is eligible only when it is independent, read-only: it does not depend on another child finding, edit shared state, create a task, request approval, take a public or external action, or determine the parent conclusion. Each eligible child receives a bounded context manifest and expected output shape; the manifest names only the files, headings, or durable references needed for that scan, and the shape names the facts, conflicts, and unresolved questions it must return. The parent owns interpretation and all follow-on work.

```yaml
parallel_context_scan_plan:
  delegation: parallel_context_scan
  execution_mode: parallel | sequential
  fallback_reason: not_applicable | latency_only
  children:
    - child_key: parent-local stable name
      scope_kind: independent_read_only
      objective: bounded inspection question
      context_manifest: [durable reference, file, or heading]
      expected_output: [findings, conflicts, unresolved_questions]
      may_write: false
      may_conclude: false
      approval_gate_may_create_child: true | false
      launch_status: pending | collected | blocked
  reconciliation_status: pending | collected | reconciled | blocked
  may_write_or_conclude: true | false
  rationale: concise provider-neutral explanation
```

Every child retains `may_write: false` and `may_conclude: false`. Reject a dependent, write-capable, unbounded, or output-opaque scope rather than widening this strategy. Do not use it to split implementation ownership, review, approval, or a dependent investigation.

## Launch And Approval Boundary

Run ordinary prelaunch checks and evaluate `launch-approval-gates.md` for each proposed child. No child may be dispatched unless its applicable `approval_gate.may_create_child` is `true`. A required pending, denied, or unavailable gate blocks that child; its prompt or a parent plan is not approval. One approved child cannot authorize another child, a broader manifest, or a later relaunch.

Use `launch-contract.md` and `child-prompt-compiler.md` for every dispatched child. The child prompt carries the bounded read-only scope, manifest, output shape, abstract profile, verification, escalation, and durable-only persistence boundary. Concrete dispatch controls remain runtime-owned.

## Reconciliation Gate

Collect every child output against its expected output shape. The parent must reconcile child outputs before any write, conclusion, merge, public action, or dependent side effect. Until reconciliation succeeds, set `may_write_or_conclude: false`; collected findings are inputs, not a parent decision. Reconciliation confirms all required outputs are collected or blocked, compares conflicts and gaps, identifies changed dependencies, and produces one synthesized parent finding or stop action. Persist only durable synthesis through `project-context`, never raw child transcripts or provider telemetry.

If outputs conflict, are incomplete, reveal dependency, or cannot be collected, keep the plan unreconciled and scan sequentially, request clarification, pause, or block as task risk requires. Do not turn an unreconciled finding into a conclusion because another child completed.

## Sequential Fallback

When runtime-supported parallel dispatch or parallel reads are unavailable, use a sequential focused scan only when only latency is lost. Preserve the same read-only scopes, manifests, output shape, approval boundary, and parent reconciliation gate. If sequential execution changes independence, verification, required controls, or side-effect safety, reassess, pause, or block instead.

## Runtime And Audit Boundaries

- `runtime-capability-probe.md` supplies child-launch and result-collection facts.
- `parallel-gui-manual-handoff.md` records child state, identifiers, observation, cancellation, and collection without making a child result a conclusion.
- `launch-result-record.md` records each launch decision; a reconciled parent outcome is durable only after this strategy's gate passes.
- Runtime mappings may specify concrete dispatch, but cannot grant write authority or bypass the shared reconciliation gate.

## Offline Validation

`scripts/verify-parallel-context-scan-launch.mjs` performs no network calls and dispatches no task. It checks this contract, shared provider neutrality, pointers from launch, handoff, audit, and mappings, plus negative fixtures for dependent or write-capable scopes, missing bounded manifests or output shapes, unreconciled writes or conclusions, unsafe sequential fallback, approval bypass, and concrete runtime leakage.
