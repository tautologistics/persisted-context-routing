# Launch-Time Enforcement Contract

Use this reference when adaptive orchestration is running in a parent agent, CLI wrapper, UI task chip, scheduler, or other launcher that can create a new task or session.

The launcher is the enforcement point for model tier and reasoning effort. A child task that has already started can follow guidance and report fallbacks, but it usually cannot honestly enforce that it was launched with a different model or effort setting.

## Conceptual Operation

```text
adaptive-orchestration.prepare_launch(task_descriptor, context_manifest, launcher_capabilities) -> launch_directive
```

Inputs:

- `task_descriptor`: the user-visible objective, scope, anchors, constraints, output intent, and context budget.
- `context_manifest`: the minimum durable project context resolved through `project-context`.
- `launcher_capabilities`: runtime-owned facts about which task/session creation controls exist before launch.

The launcher first produces an abstract `execution_profile` from `references/policy.md`, then obtains a fresh normalized capability result through `references/runtime-capability-probe.md`, validates the selected mapping through `references/runtime-mapping-schema.md`, evaluates its freshness through `references/mapping-drift-checks.md`, and finally adapts it into concrete task/session creation settings through a runtime-owned mapping. Stale, missing, or unknown probe or mapping-freshness evidence cannot be presented as mapped enforcement.

## Launch Directive Schema

Return a concise `launch_directive`:

```yaml
profile_id: optional stable identifier or summary for the profile
execution_profile: copied abstract profile from references/policy.md
launch_controls:
  model_tier:
    requested: small | standard | strong | frontier
    status: mapped | recommendation_only | approval_required | unavailable
    runtime_value: optional runtime-owned value
    behavior: provider-neutral launch behavior or fallback
  reasoning_effort:
    requested: low | medium | high
    status: mapped | recommendation_only | approval_required | unavailable
    runtime_value: optional runtime-owned value
    behavior: provider-neutral launch behavior or fallback
  delegation:
    requested: none | parallel_context_scan | implementation_plus_review | human_gate
    status: mapped | recommendation_only | approval_required | unavailable
    behavior: provider-neutral launch behavior or fallback
child_task_prompt: concise prompt to send to the child task, including objective, routed context boundary, execution profile, verification expectations, escalation rules, and durable persistence expectations
prelaunch_checks:
  - check: provider-neutral check name
    required: true | false
    status: passed | pending | failed | unavailable
approval_gate:
  required: true | false
  reasons: [ frontier | high_cost | irreversible | public | credentialed | destructive | high_consequence | human_gate | request_approval ]
  decision: not_required | pending | granted | denied | unavailable
  safe_fallback: no_launch | bounded_preparation | unsafe | not_applicable
  may_create_child: true | false
  next_required_action: none | request_approval | pause_for_review | block
effective_launch:
  may_launch: true | false
  next_required_action: none | ask_user | request_approval | pause_for_review | block
rationale: concise explanation tied to task facts, project rules, consequence, ambiguity, verification availability, and launcher capability
```

Rules:

- Produce the abstract `execution_profile` before mapping launch controls.
- Keep shared launch policy abstract. Concrete model names, effort flags, task-chip controls, CLI arguments, account settings, and provider feature names belong in runtime-owned mappings.
- Map `model_tier` and `reasoning_effort` before creating the child task whenever the launcher has authority and controls to do so.
- Before adapting a selected mapping, require a fresh mapping-drift result. Stale, missing, or unknown mapping freshness is recommendation-only only when the existing low-risk fallback is adequate; for high-risk launches it must pause for review or block rather than infer mapped enforcement.
- Do not ask the child task to "switch" models after launch as a substitute for a launch control. If launch control is unavailable, record `recommendation_only` or `unavailable` and decide whether the task may still proceed.
- For `frontier`, high-consequence, high-ambiguity, irreversible, or repeatedly failing work, do not launch automatically under weaker controls unless project rules or the user explicitly accept the fallback.
- Evaluate `approval_gate` through `launch-approval-gates.md` after capability and ordinary prelaunch checks, but before task creation, queued setup, or a manual-dispatch handoff. A required gate must be `granted` and `may_create_child: true`; a child prompt, pending approval, or pause for review is not launch authorization.
- When approval is denied or unavailable, do not create the child whenever the fallback is unsafe. A bounded-preparation fallback is allowed only when it has no gated side effect and remains separate from child creation.
- Include the abstract profile in the child task prompt even when launch controls are mapped successfully, so the child can verify the intended posture and report runtime gaps.
- Preserve `persistence_policy: durable_updates_only`; child prompts should ask for synthesized durable findings, decisions, issues, actions, non-goals, current-state changes, or questions, not raw transcripts.

## Provider Mapping Boundary

Runtime mappings translate the directive into concrete launch controls. Examples include a Codex task creation API, a Claude Code agents view or task chip, a local CLI wrapper, or a scheduler that dispatches separate agents.

Each mapping should state:

- which abstract `model_tier` values map to concrete runtime model selections;
- which abstract `reasoning_effort` values map to concrete runtime reasoning controls;
- whether delegation can be launched as parallel tasks, review tasks, task chips, or only prompt guidance;
- which approval gates must happen before task creation;
- what fallback is used when the requested model or effort is unavailable.

If a runtime can only set model or effort at launch time, treat this contract as the primary enforcement path and use `references/runtime-adapter-contract.md` only for reporting what happened after the child task starts.

When `delegation: parallel_context_scan` produces more than one child, use `references/parallel-context-scan-launch.md` before dispatch. It limits each child to an independent read-only scan with a bounded manifest and expected output, requires the existing approval gate for every child, and reserves all writes and conclusions for parent reconciliation.

When `delegation: implementation_plus_review` produces implementation followed by review, use `references/implementation-plus-review-launch.md` before dispatch. It requires separate child approval decisions, a parent-reconciled bounded implementation handoff before a separately compiled reviewer prompt, and parent reconciliation of review results before a required commit, merge, push, or other side effect. When independent review is unavailable, the strategy makes inline second-pass review explicit and pauses or blocks when true independence is material.

When `delegation: human_gate` is selected, use `references/human-gate-launch.md` before any child creation or gated action. The parent prepares the bounded action, explicit side-effect category, approval scope, and safe fallback, then pauses. Only the existing granted `approval_gate.may_create_child: true` permits the scoped child or action.

When a launch directive is one child in a parallel GUI-visible or manual handoff plan, use `references/parallel-gui-manual-handoff.md` after this contract. That reference defines how the parent records programmatic dispatch, manual dispatch, parent-visible child identifiers, progress observation, cancellation, result collection, and normalized launch states across heterogeneous child surfaces.

## Child Prompt Requirements

The child task prompt should include:

- the objective and scoped files or project area;
- the routed context boundary and any explicitly omitted context;
- the selected abstract `execution_profile`;
- concrete verification requirements;
- escalation and approval boundaries;
- instructions to report launch-control gaps if the runtime exposes them;
- durable context update expectations.

Do not put provider-specific values into the shared prompt template. A runtime-owned mapping may add concrete launch metadata beside the prompt when the destination runtime supports it.

## Launch Result State Boundary

Runtime-owned launch results must distinguish these normalized states when reporting child creation or prepared handoff back to shared orchestration:

- `created`: a child was launched and is ready or correlatable under an accepted fallback.
- `queued`: the runtime accepted launch but returned only a pending setup handle.
- `manually_required`: a human must choose controls, click, confirm, approve, or otherwise dispatch before the child exists.
- `started_with_unknown_controls`: a child appears to have started, but required model or effort control acceptance cannot be verified.
- `not_launched`: prelaunch checks, fallback policy, missing authority, or unavailable controls prevented launch.
- `rejected`: the runtime refused the dispatch request or selected controls.

Use `references/parallel-gui-manual-handoff.md` for the full result shape. Schemas, audit persistence, launch strategies, drift checks, and end-to-end scenarios remain separate follow-on responsibilities.
