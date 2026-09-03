# Parallel GUI And Manual Handoff Semantics

Use this reference when adaptive orchestration needs to prepare parallel child work across runtimes whose child-task surfaces differ. Some parent runtimes can dispatch child work programmatically. Others can prepare a GUI-visible row, chip, fork, or prompt that a human must confirm before the child begins.

This contract is provider-neutral at the shared layer. It defines normalized behavior, launch states, manual handoff prompt shape, and result collection rules. Runtime-owned mappings must supply concrete commands, aliases, tool schemas, UI control names, hook fields, account settings, environment variables, and source-specific identifiers.

## Conceptual Operation

```text
adaptive-orchestration.prepare_parallel_handoff(launch_directives, runtime_surface_capabilities) -> parallel_handoff_plan
```

Inputs:

- `launch_directives`: one or more directives from `references/launch-contract.md`, each with an abstract `execution_profile`, child prompt, prelaunch checks, and effective launch decision.
- `runtime_surface_capabilities`: fresh normalized facts from `references/runtime-capability-probe.md` for child launch, GUI/manual handoff, subagent controls, and child identifiers.

The parent must produce the abstract profile and map available launch controls before preparing any child. If model tier or reasoning effort controls exist for the selected surface, apply them through pre-dispatch runtime controls. Child prompt text may carry the abstract profile and fallback disclosure, but it is not a substitute for launch metadata.

## Surface Comparison

Runtime-owned mappings should compare child surfaces using these normalized dimensions:

| Surface class | Programmatic dispatch | Manual dispatch | Parent-visible child identifier | Progress observation | Cancellation | Result collection |
| --- | --- | --- | --- | --- | --- | --- |
| Parent-created GUI-visible task | Supported when the parent control plane can create a separate task with launch controls. | User action is required when the parent can only prepare the task request or when a GUI selector must be chosen by a human. | Returned when the creation call produces a ready child; queued when setup returns only a pending handle; unknown when the GUI does not expose a correlatable identifier. | Supported when the parent can read child status by identifier; correlatable when only a visible row or task name can be matched. | Supported only when a parent or user control can stop that child; otherwise user action or unknown. | Supported when the parent can read the child final output by identifier; manual when the human must copy or report the result. |
| In-process subagent workflow | Supported only when the runtime exposes a child-run mechanism that the parent can invoke. | Not applicable unless the runtime asks a human to choose child controls or approve the spawn. | Returned or correlatable only when the runtime exposes a distinct child id, row, event, or result object; otherwise unknown. | Supported when child status is visible to the parent; unknown when only the final merged answer is visible. | Supported only when the runtime exposes per-child cancellation; otherwise cancellation applies to the parent turn or is unknown. | Supported when the parent receives a structured child result; otherwise treat the merged answer as inline review or guidance, not an independent child artifact. |
| Agent-view row or equivalent UI dispatcher | Supported when a parent can open the dispatcher with mapped defaults and submit child prompts. | User action is required when the parent can prepare the prompt but a human must choose controls, click launch, or confirm permissions. | Returned when the row/session id is exposed; correlatable when a row name or visible session can be matched; unknown otherwise. | Supported when row status is visible or queryable; manual when the human must observe it. | Supported when the dispatcher exposes row cancellation; manual when only the human can stop it. | Supported when the parent can retrieve row output; manual when a human must transfer the output. |
| Forked skill, forked session, or background child | Supported when the runtime can start a fork or background child with pre-dispatch controls. | User action is required when a human must select fork/background controls or approve isolation. | Returned or correlatable when the runtime emits a child, fork, job, or session id; queued when setup is pending; unknown otherwise. | Supported when the runtime exposes child status or completion events; unknown if only the parent transcript mentions that work was started. | Supported only with an exposed stop control for that child; otherwise manual or unknown. | Supported when the parent can await or read the child result; manual when the child writes output somewhere the human must inspect. |
| Desktop task chip or equivalent human-clicked affordance | Not supported unless the runtime lets the parent click or dispatch it under the user's authority. | Supported as a prepared handoff when a human must click the chip and choose any required controls before launch. | Pending user action until clicked; returned, correlatable, or unknown only after the runtime exposes a created child. | Manual by default unless the parent can observe the created child after the click. | Manual by default unless the created child exposes a parent-visible cancellation path. | Manual by default unless the created child can be correlated and read by the parent. |

These classes are intentionally abstract. The runtime mapping may label the concrete Codex app task surface, Codex subagent path, Claude Code agent-view row, Claude Code forked skill or background agent, or Claude Code desktop task chip, but shared orchestration consumes only the normalized capabilities and launch result states.

## Manual Handoff Prompt Shape

When the parent cannot complete dispatch itself, it must return a manual handoff prompt that a human can act on without adding missing policy. The prompt should be concise and structured:

```text
Manual launch required

Objective: <child objective>
Surface: <runtime-owned surface label or abstract surface class>
Before launch:
- Choose the runtime controls that map to abstract model_tier: <small | standard | strong | frontier>.
- Choose the runtime controls that map to abstract reasoning_effort: <low | medium | high>.
- Confirm any approval, isolation, or side-effect gate listed below.
Child prompt:
<portable child_task_prompt>
After launch:
- Report the child identifier or visible row/session handle if one appears.
- Report whether the selected controls were accepted, rejected, unavailable, or unknown.
- Report where progress, cancellation, and final result can be observed.
Fallback:
<pause, block, recommendation-only, or relaunch rule from the launch directive>
```

The manual prompt must not encode concrete model aliases, command flags, tool names, environment variables, endpoints, or account-specific settings in shared policy. A runtime-owned mapping may add those details beside this prompt for its own operator instructions.

## Launch Result States

Every attempted or prepared child launch must produce a compact normalized result. Runtime mappings may add concrete fields, but shared orchestration consumes this shape:

```yaml
parallel_launch_result:
  child_key: stable parent-local name for this planned child
  surface_class: parent_created_gui_task | in_process_subagent | agent_view_row | forked_or_background_child | desktop_task_chip | other
  dispatch_mode: programmatic | manual | mixed | unavailable
  control_application:
    model_tier: mapped | recommendation_only | approval_required | unavailable | unknown
    reasoning_effort: mapped | recommendation_only | approval_required | unavailable | unknown
  launch_state: created | queued | manually_required | started_with_unknown_controls | not_launched | rejected
  child_identifier:
    parent_visibility: returned | correlatable | not_returned | unknown
    identifier_state: ready | queued | pending_user_action | unknown | not_applicable
  progress_observation: supported | manual | unavailable | unknown
  cancellation: supported | manual | unavailable | unknown
  result_collection: supported | manual | unavailable | unknown
  next_required_action: none | ask_user | request_approval | pause_for_review | relaunch | block
  rationale: concise provider-neutral explanation
```

Use the states as follows:

- `created`: the child has been launched and a ready parent-visible or correlatable child exists.
- `queued`: the parent received only a setup or pending handle; the child is not ready for follow-up until materialized.
- `manually_required`: the parent prepared a handoff, but a human must choose controls, click, approve, or otherwise dispatch before the child exists.
- `started_with_unknown_controls`: the child appears to have started, but the parent cannot verify whether required model or effort controls were accepted. Continue only when that uncertainty is adequate for the task's consequence, ambiguity, and verification policy.
- `not_launched`: prelaunch checks, fallback policy, missing authority, or unavailable controls prevented launch.
- `rejected`: the runtime refused the launch, controls, approval, or dispatch request.

Do not collapse `manually_required` into `queued`: queued means the runtime accepted a launch request and setup is pending; manually required means the runtime has not launched the child because a human action remains. Do not collapse `started_with_unknown_controls` into `created`: created means required controls are known to be accepted or the fallback explicitly permits missing controls.

## Coordination Rules

For parallel launch plans:

1. For `parallel_context_scan`, follow `parallel-context-scan-launch.md`: split only independent read-only scopes with bounded manifests and expected output shapes. A parent must reconcile child outputs before edits, conclusions, merges, public actions, or other dependent side effects.
2. For `implementation_plus_review`, follow `implementation-plus-review-launch.md`: evaluate each child approval gate separately, reconcile implementation into bounded review input before reviewer dispatch, and reconcile review output before any required commit, merge, push, or dependent side effect.
3. For `human_gate`, follow `human-gate-launch.md`: prepare the exact side-effect category and safe fallback, then mark the handoff `manually_required` or `not_launched` until the existing approval gate grants the bounded action.
4. Apply model tier and reasoning effort through pre-dispatch controls for each child whenever the selected surface supports them.
5. If any child requires manual dispatch, return the manual handoff prompt and mark that child `manually_required` until the human action is confirmed.
6. If a child starts but required controls are unknown, use `started_with_unknown_controls` and immediately apply the safe fallback from `references/runtime-capability-probe.md`, `references/control-reconciliation.md`, and `references/reassessment.md`.
7. Record parent-visible identifiers independently from progress, cancellation, and result collection. A visible identifier does not guarantee progress observation or cancellation.
8. Treat prompt-only model or effort instructions as `recommendation_only`, never as `mapped`.
9. Preserve child prompt portability. Concrete runtime metadata belongs in launch controls or runtime-owned manual instructions, not in shared prompt text.

## Contract Boundaries

- `references/runtime-capability-probe.md` supplies the fresh normalized capability facts for GUI/manual handoff, subagent support, and child identifiers.
- `references/launch-contract.md` supplies each child's launch directive and remains the preferred place to enforce model and effort before dispatch.
- `references/control-reconciliation.md` governs already-running sessions or children whose active controls may not match the requested profile.
- `references/runtime-adapter-contract.md` records effective behavior after a child or current session is running; it must not upgrade manual prompt text into enforced controls.
- `references/provider-mapping.md` owns concrete runtime values and surface-specific instructions.
- `references/reassessment.md` decides whether unknown or weaker controls require ask, approval, pause, relaunch, or block.
- AO-020 through AO-031 still own schemas, prompt compilation, audit persistence, approval gates, delegation strategies, drift checks, end-to-end scenarios, packaging, and policy feedback unless this result shape exposes a direct input they must later formalize.
