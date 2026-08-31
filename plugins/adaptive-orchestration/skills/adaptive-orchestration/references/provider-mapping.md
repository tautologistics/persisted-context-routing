# Provider And Runtime Mapping

Use this optional reference only when adapting an abstract `execution_profile` to a specific provider, CLI, IDE, hosted agent runtime, or local wrapper.

The shared adaptive orchestration skill core and `references/policy.md` must continue to use abstract values such as `model_tier: small | standard | strong | frontier`, `reasoning_effort: low | medium | high`, delegation modes, context policies, verification policies, and escalation policies. Exact model names, runtime flags, endpoint names, account settings, environment variables, feature gates, and service-specific capability checks belong outside shared policy.

Before adding runtime-specific values, read `references/runtime-capability-probe.md`, `references/control-reconciliation.md`, and `references/runtime-adapter-contract.md`. Provider mappings should normalize concrete discovery into the probe contract before a shared caller maps controls, feed reconciliation with current-session observation and in-session switch facts when a running session starts, feed the adapter contract's `runtime_capabilities` input after launch, and return its `runtime_application_result` shape after applying an `execution_profile`.

Runtime-owned mapping examples may live under `references/runtime-mappings/` or outside the shared skill package beside the adapter that consumes them. Each mapping file should be clearly labeled runtime-specific and should keep concrete values out of shared policy references.

When a parent runtime can create a new task or session, read `references/launch-contract.md` before mapping provider values. Launch-time model and reasoning controls are the preferred enforcement path; post-launch adapters should report what happened rather than pretending they can change a child task's launch settings after it starts.

When a runtime mapping covers GUI-visible parallel work, manual task chips, agent rows, subagents, forks, or background children, also read `references/parallel-gui-manual-handoff.md`. Keep concrete surface names, UI instructions, flags, aliases, fields, and identifiers in the runtime-owned mapping, then export only the normalized dispatch mode, control status, launch state, identifier visibility, progress observation, cancellation, result collection, and next action.

## Where Runtime-Specific Values Belong

Configure provider-specific values in one of these runtime-owned locations:

- a local adapter or wrapper that translates `execution_profile` fields into runtime options;
- a project-local configuration file that is intentionally excluded from shared portable skill policy;
- a plugin or marketplace package manifest when the value is packaging metadata rather than orchestration policy;
- runtime documentation that explains how a human operator should choose equivalent settings.

The mapping can translate abstract profile fields into concrete runtime behavior, for example:

```yaml
model_tier:
  small: runtime-specific lightweight model or mode
  standard: runtime-specific default model or mode
  strong: runtime-specific stronger model or mode
  frontier: runtime-specific highest-capability model or mode
reasoning_effort:
  low: runtime-specific low-effort setting
  medium: runtime-specific default-effort setting
  high: runtime-specific high-effort setting
```

Keep these mappings versioned near the runtime that consumes them. Do not copy provider-specific names or flags back into shared `SKILL.md`, `references/policy.md`, `references/reassessment.md`, or `references/project-context-handoff.md`.

## Contract Boundary

A runtime-specific mapping may define concrete values for capabilities such as model selection, reasoning controls, delegation mechanisms, approval prompts, pause behavior, verification runners, context limits, and persistence hooks. The mapping should translate those runtime facts into provider-neutral contract statuses:

- `applied`: the runtime can enforce the abstract profile field directly.
- `emulated`: the runtime cannot enforce it directly, but the agent or wrapper can safely approximate the intent through visible instructions, sequencing, review, or verification.
- `unsupported`: the runtime has no safe direct or emulated behavior for the field.
- `approval_required`: the runtime or user must satisfy an approval, review, credential, permission, or side-effect gate before continuing.

Keep concrete runtime values in the mapping itself. Shared policy should only consume the resulting status, degradation, and effective behavior.

For in-session reconciliation, mappings may document runtime-owned procedures for observing the active model or effort, requesting a change, confirming user action, and verifying effective timing. Shared reconciliation consumes only normalized facts such as observed status, freshness, enforcement mode, confirmation status, effect timing, verification status, fallback mode, and next action.

## Optional Cost Accounting

Cost accounting belongs in runtime-owned mappings or adapters, not in shared profile selection policy. A mapping may include provider-specific price data, usage meters, billing units, or local estimating rules only in the runtime-owned location that consumes them.

If the adapter reports cost, it should append the optional `cost_observation` from `references/runtime-adapter-contract.md`. Label projected, configured, or operator-supplied values as estimates. Use measured labeling only when the adapter reads a runtime-owned meter or authoritative usage report. If no responsible estimate or measurement is available, omit the observation.

Cost observations are advisory. They must not rewrite the abstract `execution_profile`, select model tiers solely by price or token budget, or move provider-specific price data into shared `SKILL.md`, `references/policy.md`, `references/reassessment.md`, or `references/project-context-handoff.md`.

## Model And Reasoning Application

Mappings should define how the runtime handles `model_tier` and `reasoning_effort` after the core skill has already produced an abstract profile. The mapping may contain concrete runtime choices, but its exported result should use the AO-009 contract statuses:

- direct runtime enforcement maps to `applied`;
- method-level approximation maps to `emulated`;
- recommendation-only fallback maps to `unsupported` with `degradation: explicit_guidance`;
- permission, account, cost, review, or side-effect gates map to `approval_required`.

A mapping must not reject or rewrite an `execution_profile` just because the requested tier or effort cannot be directly enforced. It should record the original abstract value, the attempted or available runtime behavior, and the closest safe behavior. If the closest behavior is insufficient for the task's consequence, ambiguity, or verification requirements, the mapping should set the effective next action to `pause_for_review` or `block` according to `references/reassessment.md`.

For reasoning effort, prefer emulation through visible working method when native controls are absent. For model tier, prefer recommendation-only fallback when direct switching is absent, because a working method cannot honestly emulate a different model capability. Runtime-owned mappings may still describe a local launch-time selection when the runtime can choose the execution environment before work begins.

## Unsupported Runtime Capabilities

Missing runtime support should degrade to explicit guidance, not failure.

If a runtime cannot enforce a selected field, state the recommendation and use the closest available safe behavior. For example:

- if model switching is unavailable, keep the abstract `model_tier` recommendation in the profile rationale;
- if reasoning-effort flags are unavailable, state the intended effort level and apply it through the agent's working method;
- if subagent delegation is unavailable, perform an inline second-pass review when the profile calls for `implementation_plus_review`;
- if approval, pause, or blocking controls are unavailable, ask the user directly or stop before unsafe side effects.

Treat unsupported mappings as an implementation limitation of the runtime adapter. They should not make the adaptive orchestration assessment invalid.
