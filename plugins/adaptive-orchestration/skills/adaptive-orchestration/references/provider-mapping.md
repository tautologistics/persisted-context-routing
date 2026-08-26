# Provider And Runtime Mapping

Use this optional reference only when adapting an abstract `execution_profile` to a specific provider, CLI, IDE, hosted agent runtime, or local wrapper.

The shared adaptive orchestration skill core and `references/policy.md` must continue to use abstract values such as `model_tier: small | standard | strong | frontier`, `reasoning_effort: low | medium | high`, delegation modes, context policies, verification policies, and escalation policies. Exact model names, runtime flags, endpoint names, account settings, environment variables, feature gates, and service-specific capability checks belong outside shared policy.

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

## Unsupported Runtime Capabilities

Missing runtime support should degrade to explicit guidance, not failure.

If a runtime cannot enforce a selected field, state the recommendation and use the closest available safe behavior. For example:

- if model switching is unavailable, keep the abstract `model_tier` recommendation in the profile rationale;
- if reasoning-effort flags are unavailable, state the intended effort level and apply it through the agent's working method;
- if subagent delegation is unavailable, perform an inline second-pass review when the profile calls for `implementation_plus_review`;
- if approval, pause, or blocking controls are unavailable, ask the user directly or stop before unsafe side effects.

Treat unsupported mappings as an implementation limitation of the runtime adapter. They should not make the adaptive orchestration assessment invalid.
