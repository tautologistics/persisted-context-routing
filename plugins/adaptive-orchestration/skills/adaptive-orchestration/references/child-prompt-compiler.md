# Child Prompt Compiler

Use this reference when a parent launcher must turn a `launch_directive` into the
`child_task_prompt` text it sends to a new child task or session. It is the single
provider-neutral compiler so that Codex, Claude Code, and future runtimes produce
the same child prompt from the same directive.

The compiler consumes only the abstract parts of the directive. Concrete model
names, reasoning flags, thinking or effort values, task-chip labels, endpoints,
and account settings are never written into the prompt; a runtime-owned mapping
attaches those as pre-dispatch launch metadata beside the prompt, as described in
each mapping's "Child Prompt Additions" section.

This reference does not launch anything, does not select a profile, and does not
replace `launch-contract.md`, `launch-directive-fixtures.md`,
`runtime-capability-probe.md`, or `control-reconciliation.md`. It only defines how
the child prompt string is built and validated.

## Conceptual Operation

```text
adaptive-orchestration.compile_child_prompt(launch_directive) -> child_task_prompt
```

Input: a valid `launch_directive` from `launch-contract.md`, containing an abstract
`execution_profile` and a `launch_controls` block whose `model_tier`,
`reasoning_effort`, and `delegation` entries each carry a `requested` abstract
value and a `status` of `mapped`, `recommendation_only`, `approval_required`, or
`unavailable`.

Output: a single `child_task_prompt` string containing the required sections
below, in order, using only abstract values.

## Required Prompt Sections

Every compiled prompt must contain these sections, in this order. They match the
"Portable Child Prompt Shape" in `launch-directive-fixtures.md` and the "Child
Prompt Requirements" in `launch-contract.md`.

```text
Objective: <user-visible outcome, no concrete runtime metadata>
Scope: <included surface and explicit non-goals>
Routed context boundary: <selected references and deliberately omitted areas>
Selected execution profile: <every abstract execution_profile field, verbatim>
Verification: <specific required checks implied by verification_policy and the task>
Escalation: <approval, review, and stop boundaries; report launch-control gaps if the runtime exposes them>
Durable persistence: return only synthesized decisions, findings, issues, actions, current-state changes, or questions; do not persist raw transcripts.
Launch controls: <the launch-control disclosure defined below>
```

The `Selected execution profile` section must reproduce every field of
`launch_directive.execution_profile` (`task_class`, `complexity`, `consequence`,
`ambiguity`, `model_tier`, `reasoning_effort`, `delegation`, `context_policy`,
`verification_policy`, `escalation_policy`, `persistence_policy`) using its abstract
value. This is the child's copy of the intended posture; it is not a duplicate of
any launch control, because it names abstract tiers and efforts only.

## Compilation Rules

- Use only abstract values. Never read or emit
  `launch_controls.<control>.runtime_value`, and never write a concrete model
  name, CLI flag, thinking or effort value, task-chip label, or account setting
  into any section.
- Reproduce the abstract `execution_profile` unchanged. A failed, rejected, or
  unavailable launch control does not alter the profile the prompt carries.
- Do not duplicate concrete model or reasoning metadata that rides through launch
  controls. When `launch_controls.model_tier.status` or
  `launch_controls.reasoning_effort.status` is `mapped`, the prompt states only
  that the control was applied as pre-dispatch launch metadata and that the
  abstract profile above is the intended posture. The concrete value stays in the
  runtime-owned mapping.
- Keep the prompt identical across runtimes. The same directive compiles to the
  same string for Codex and for Claude Code.

### Launch-Control Disclosure

The `Launch controls` section is built from the three `launch_controls` statuses:

- When `model_tier`, `reasoning_effort`, and `delegation` are all `mapped`: state
  that all requested launch controls were applied as pre-dispatch task-creation
  metadata, that the abstract profile above is the intended posture, and that the
  child should report any runtime gap it can observe.
- When any control is `recommendation_only` or `unavailable`: include a fallback
  disclosure line for that control naming its abstract `requested` value, stating
  that it was `recommendation_only` or `unavailable` at launch and was **not
  enforced through launch controls**, and instructing the child to treat the
  abstract profile as the intended posture, check active controls through
  `control-reconciliation.md` when the runtime exposes current-session
  observation, report the launch-control gap, and stop rather than silently
  proceed when the un-enforced posture is inadequate for the task's consequence,
  ambiguity, or verification policy.
- When any control is `approval_required`: include a line naming that control and
  stating the child must not proceed past the gated action until the required
  approval is recorded; prompt text is not approval.

The fallback disclosure is mandatory whenever a control is not `mapped`. A prompt
that omits it while a control is `recommendation_only`, `unavailable`, or
`approval_required` is invalid.

## Portability

The compiled prompt is provider-neutral and is the same for every runtime.
Runtime-owned mappings must not fork the prompt structure; they only attach
concrete launch metadata next to it:

- `runtime-mappings/codex-task-launch.md` sends concrete `model` and `thinking`
  values through Codex task-creation metadata and passes this compiled prompt
  unchanged.
- `runtime-mappings/claude-code-task-launch.md` sends concrete model alias and
  effort values through CLI, agent-view, or task-chip launch controls and passes
  this compiled prompt unchanged.

If a runtime cannot apply a control, that mapping records
`recommendation_only` or `unavailable`, and the compiler adds the fallback
disclosure for that control. The prompt body still names only abstract values.

For `human_gate`, use `human-gate-launch.md` before creating a child. A compiled prompt may describe a later stop boundary, but it cannot authorize child creation or the gated action.

## Offline Validation

`scripts/verify-child-prompt-compiler.mjs` is the offline checker. It performs no
network calls and dispatches no task. It:

1. confirms this reference defines the conceptual operation, the ordered required
   sections, the abstract-only rule, the no-duplicate-metadata rule for mapped
   controls, the mandatory fallback disclosure for non-`mapped` controls, and the
   Codex/Claude Code portability statement;
2. confirms this reference and the other shared-core policy files stay
   provider-neutral, with no concrete model names, flags, thinking or effort
   values, or task-chip labels;
3. confirms both runtime mappings point at this compiler as the source of the
   child prompt structure;
4. compiles child prompts from representative directives and runs negative
   self-test fixtures proving that a missing required section, concrete
   model/effort metadata leaking into the prompt while launch controls are
   `mapped`, and an absent fallback disclosure while a launch control is
   `unavailable` each fail validation.

Exit code `0` means the compiler contract holds and every negative fixture was
correctly rejected. Exit code `1` lists the specific failures.
