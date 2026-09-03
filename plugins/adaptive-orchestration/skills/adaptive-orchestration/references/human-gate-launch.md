# Human-Gate Launch Strategy

Use this reference when a parent launcher receives `delegation: human_gate`. It is a narrow provider-neutral strategy for preparing one clearly bounded approval-required action, explaining it to the approver, and pausing before child creation or that action. It reuses the pre-creation decision in `launch-approval-gates.md`; it does not create a second approval system, a general multi-agent API, a transcript store, or a prompt-based substitute for approval.

Runtime-owned mappings and adapters choose concrete approval mechanics, dispatch, identifiers, controls, and UI details. Shared policy consumes only the bounded action description, a normalized gate decision, and synthesized durable outcome.

## Conceptual Operation

```text
adaptive-orchestration.prepare_human_gate(launch_directive, gated_action_context, capability_probe_result) -> human_gate_plan
```

The parent gathers only enough routed context to state the proposed gated action exactly: its bounded objective and scope, the explicit `side_effect_category`, the consequence-relevant facts, and its safe fallback. Missing any of those facts is an open blocker, not permission to infer them or launch a child.

## Plan Shape

```yaml
human_gate_plan:
  delegation: human_gate
  gated_action:
    objective: bounded action the approval would permit | omitted
    scope: explicit boundary and non-goals | omitted
    side_effect_category: high_cost | irreversible | public | credentialed | destructive | high_consequence | other | omitted
    rationale: concise consequence-relevant explanation | omitted
  approval_preparation:
    context_status: ready | blocked
    safe_fallback: no_launch | bounded_preparation | unsafe | omitted
    request_summary: bounded action, side-effect category, approval scope, and fallback | omitted
  approval_gate:
    decision: pending | granted | denied | unavailable
    may_create_child: true | false
    next_required_action: none | request_approval | pause_for_review | block
  parent_state: preparing | paused_for_approval | approved_for_bounded_action | blocked
  child_creation: not_attempted | permitted | not_applicable
  durable_outcome: approved_decision | open_blocker | omitted
```

`gated_action.objective`, `gated_action.scope`, `gated_action.side_effect_category`, and `approval_preparation.safe_fallback` are required before an approval request can be prepared. `request_summary` is a concise explanation for the approval boundary, not an approval transcript and not a child prompt.

## Preparation, Pause, And Grant Boundary

1. Resolve the smallest sufficient context manifest and obtain fresh normalized capability facts.
2. Describe the exact gated action, its scope and non-goals, the explicit side-effect category, the approval scope, and the safe fallback. If the parent cannot do so, set `context_status: blocked`, keep `child_creation: not_attempted`, and persist only an open blocker when it is durable.
3. Evaluate the existing `launch-approval-gates.md` contract. For `human_gate`, its gate is required; `pending`, `denied`, or `unavailable` never permit child creation.
4. With a ready pending gate, present only the bounded request summary and pause in `paused_for_approval`. The parent may perform the separately identified `bounded_preparation` fallback only when it has no gated side effect; it may not create a child or begin the gated action.
5. A child may be created or the bounded gated action may begin only after an explicit scoped grant normalizes to `approval_gate.decision: granted` and `approval_gate.may_create_child: true`. Mark `child_creation: permitted` only then. A prompt, task plan, pending request, prior unrelated approval, or a child response is never a grant.
6. A denial, unavailable approval authority, missing context, changed scope, or changed side-effect category returns the plan to `blocked` or `paused_for_approval`; reassess the existing gate rather than carrying a grant forward.

Approval applies only to the stated action, scope, and side-effect category. It does not authorize a broader action, another child, a new category, or a later relaunch.

## Persistence And Runtime Boundary

Persist through `project-context` only the synthesized approved decision (bounded action, approved scope, side-effect category, and safe fallback) or an open blocker and follow-up action. Never persist a raw approval transcript, credentials, provider telemetry, opaque approval values, or concrete runtime mechanics.

`launch-contract.md` remains the pre-creation authority. `launch-approval-gates.md` remains the sole normalized approval contract. `runtime-capability-probe.md` supplies freshness and approval capability facts; `child-prompt-compiler.md` cannot turn prompt text into permission; `launch-result-record.md` records only the compact normalized result; and `parallel-gui-manual-handoff.md` may record a prepared manual handoff but cannot bypass the gate. Runtime mappings may implement the approved dispatch only after this plan permits it.

## Offline Validation

`scripts/verify-human-gate-launch.mjs` performs no network calls and dispatches no task. It checks provider neutrality, required cross-reference pointers, and negative cases for missing gated-action context, child launch or action before grant, missing side-effect category or fallback, raw approval-transcript persistence, approval bypass, and concrete-runtime leakage.
