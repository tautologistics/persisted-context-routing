# Reassessment And Escalation

Use this reference when new information may invalidate the current `execution_profile`, or when execution policy may need to stop for human input.

Reassessment and escalation are policy recommendations. The runtime decides what can be enforced directly, including model switching, approval prompts, subagent delegation, pausing, or blocking. When a runtime cannot enforce a selected outcome, state the recommended policy explicitly and continue only within the user's instructions and the runtime's available controls.

## Reassessment Triggers

Recompute the execution profile when any of these triggers appear:

- `failed_verification`: expected tests, checks, review, validation, or acceptance criteria fail, especially after an attempted fix.
- `changed_scope`: the task expands, narrows, moves to a different subsystem, changes output intent, or adds/removes constraints.
- `new_high_consequence_evidence`: new information raises the consequence to `high` or `irreversible`, including security, privacy, data integrity, production reliability, legal, financial, health, public-release, credential, or destructive-operation risk.
- `context_contradiction`: project context, source files, user instructions, decisions, plans, or observed behavior contradict the current assumptions or plan.
- `user_correction`: the user corrects the objective, constraints, interpretation, priority, implementation direction, or previous agent behavior.

Reassessment should be narrow. Update only the fields affected by the trigger unless the evidence changes the task class, consequence, ambiguity, or verification strategy.

## Escalation Outcomes

Set `escalation_policy` to the lowest sufficient stopping or review outcome:

- `ask_clarifying_question`: use when missing or contradictory information would materially change the result and a safe default is not available.
- `request_approval`: use before irreversible, destructive, credentialed, external, high-cost, public, or otherwise high-consequence side effects.
- `pause_for_review`: use when a safe slice can be completed, but consequence, ambiguity, public contract impact, or repeated verification risk warrants user or independent reviewer inspection before continuing.
- `block`: use when required information, permissions, credentials, runtime capability, external state, or safety constraints make progress unsafe or impossible.

If none of these outcomes is needed, keep `escalation_policy: continue` and document any material assumptions in the profile rationale.

## Trigger To Outcome Guidance

| Trigger | Typical reassessment changes | Typical escalation outcome |
| --- | --- | --- |
| `failed_verification` | Raise `verification_policy`; consider raising `reasoning_effort`, `model_tier`, or `delegation` after repeated failure. | `pause_for_review` for repeated or unexplained failure; `block` if required verification cannot run and no substitute is acceptable. |
| `changed_scope` | Reclassify task, scope, complexity, context policy, and verification plan. | `ask_clarifying_question` when the new scope is ambiguous; `request_approval` when it adds irreversible or external side effects. |
| `new_high_consequence_evidence` | Raise `consequence`, usually raise `model_tier`, `reasoning_effort`, `verification_policy`, and review requirements. | `request_approval` before side effects; `pause_for_review` before continuing a safe slice. |
| `context_contradiction` | Raise `ambiguity`; refresh routed context or isolate exploration before changing state. | `ask_clarifying_question` when user intent decides the conflict; `block` when the contradiction prevents safe execution. |
| `user_correction` | Rebuild the task descriptor and profile from the corrected instruction. | `ask_clarifying_question` only if the correction remains ambiguous; otherwise continue under the corrected direction. |

Do not escalate merely because a task is time-consuming or because broader context exists. Escalate when proceeding would create material risk, violate explicit constraints, or depend on facts or capabilities that are not available.

## Enforcement Boundary

Adaptive orchestration recommends the profile and escalation policy. Enforcement is runtime-specific:

- If the runtime supports the outcome, use its native mechanism for approval, pause, delegation, model selection, or blocking.
- If the runtime does not support the outcome directly, state the recommended policy and use the closest available safe behavior.
- If no safe behavior exists, set `escalation_policy: block` and stop with the missing requirement.

When `references/control-reconciliation.md` determines that a running session cannot verify or enforce adequate current controls, `relaunch` is a runtime next action rather than a new core `escalation_policy` value. Use it only when an outer launcher can start a new task or session with known adequate controls; otherwise fall back to `pause_for_review` or `block`.

Provider-specific model names, CLI flags, transport metadata, and approval mechanisms belong in runtime adapters or provider mapping references, not in this core reassessment policy.
