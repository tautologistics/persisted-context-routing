# Launch Approval Gates

Use this reference after `launch-contract.md` has produced a directive and before
a parent creates, queues, or asks a human to create a child task. It defines the
provider-neutral decision about whether creating the child itself requires
approval. Runtime-owned mappings supply the concrete approval prompt, permission,
account check, or manual control; shared policy never names those mechanics.

## Conceptual Operation

```text
adaptive-orchestration.evaluate_launch_approval(launch_directive, approval_context, capability_probe_result) -> launch_approval_gate
```

`approval_context` contains only the proposed child purpose, known side-effect
categories, whether a safe no-launch or bounded-preparation fallback exists, and
the available approval authority. It must not carry an approval transcript,
credential, provider telemetry, or runtime-specific approval value.

## Gate Shape

```yaml
launch_approval_gate:
  required: true | false
  reasons:
    - frontier | high_cost | irreversible | public | credentialed | destructive | high_consequence | human_gate | request_approval
  decision: not_required | pending | granted | denied | unavailable
  safe_fallback: no_launch | bounded_preparation | unsafe | not_applicable
  may_create_child: true | false
  next_required_action: none | request_approval | pause_for_review | block
  rationale: concise provider-neutral explanation
```

## Decision Rules

Evaluate this gate after the fresh capability probe and all ordinary prelaunch
checks, but before any task-creation request, queued setup, manual-dispatch
handoff, or child prompt is treated as a launch authorization.

A gate is required when the proposed child is frontier, is high-cost,
irreversible, public, credentialed, destructive, or otherwise high-consequence;
when `delegation: human_gate`; or when `escalation_policy: request_approval`.
The side-effect category is an explicit task or runtime-adapter fact, not an
inference from a provider, model name, price, or prompt.

- No gate: set `decision: not_required`, `may_create_child: true`, and
  `next_required_action: none`.
- Required and explicitly granted: set `decision: granted` and permit creation
  only within the approved objective and scope.
- Required and pending: do not create the child; set
  `next_required_action: request_approval`.
- Required and denied: do not create the child. A `bounded_preparation`
  fallback may be offered only if it has no gated side effect and does not
  silently become the proposed child launch; otherwise set `safe_fallback:
  unsafe` and `next_required_action: block`.
- Required and unavailable: do not create the child. Use
  `pause_for_review` only when a safe no-launch or bounded-preparation decision
  needs review; use `block` whenever the available fallback is unsafe.

Approval grants are scoped to the stated child purpose and expiration or change
boundary supplied by the runtime-owned mechanism. A grant does not authorize a
new side-effect category, broader scope, another child, or a later relaunch.
Reassess the gate when scope, consequence, or the selected launch surface changes.

## Integration

- `launch-contract.md` carries the gate in the directive and requires
  `may_create_child: true` before dispatch.
- `human_gate` is a gate reason, not a prompt-only delegation fallback.
- `request_approval` is the action for a pending required gate; prompt text is
  never approval.
- `pause_for_review` is for reviewing a safe no-launch or bounded-preparation
  fallback, never permission to dispatch past an unresolved gate.
- `runtime-capability-probe.md` supplies whether a runtime can request or record
  approval; stale, missing, or unknown approval evidence is not a grant.
- `child-prompt-compiler.md` may tell a child to stop at a later gated action,
  but cannot authorize creating that child.
- `launch-result-record.md` records the compact gate decision, not raw approval
  text or provider telemetry.

## Runtime Boundary And Persistence

Mappings and adapters own concrete approval mechanics and normalize their result
to this shape. They must never substitute recommendation-only prompt guidance for
a required gate. Persist only a synthesized approved decision, durable blocker,
or follow-up action through `project-context`; exclude approval transcripts,
credentials, and telemetry.

## Offline Validation

`scripts/verify-launch-approval-gates.mjs` checks this shared contract, its
runtime-mapping pointers, provider neutrality, and negative cases for missing
gate data, unsafe denied/unavailable fallback, and concrete-runtime leakage.
