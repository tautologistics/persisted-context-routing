# Adaptive Orchestration Roadmap

Use this file to launch implementation and evaluation sessions after the AO-001 through AO-007 portable-policy MVP.

## Current Capability Baseline

The skill is currently a portable instruction and policy package. It can guide an agent to resolve routed project context, assess a task, produce an abstract `execution_profile`, recommend reassessment/escalation behavior, and persist only durable synthesized outcomes through `project-context`.

Manual evaluation scenarios now exist for the current example classes, failed-verification reassessment, and unsupported runtime capability fallback.

It does not yet implement a packaged launcher, but launch-time enforcement is now the primary next target. The portable runtime adapter contract is defined, the first runtime-owned mapping example exists, model switching application policy is documented, optional cost observations are bounded to runtime adapters, and the next slice must let parent agents or task launchers apply model and reasoning controls before child task creation.

## Roadmap

### Phase 1: Evaluation Harness

Use the current skill manually against fixed task prompts before adding runtime enforcement. This produces evidence for whether the policy is clear enough for agents to follow.

### Phase 2: Runtime Adapter Shape

Define a small adapter contract that can consume an `execution_profile` and report which fields a runtime can enforce directly, emulate through instructions, or cannot support.

### Phase 2B: Launch-Time Enforcement

Define and implement parent-launcher contracts that consume an `execution_profile` before task creation, map abstract `model_tier` and `reasoning_effort` into runtime task/session controls, and include the profile and verification policy in the child task prompt.

### Phase 3: Runtime-Specific Mappings

Add provider/runtime mapping files outside shared core policy. These may include concrete model names, flags, approval mechanisms, and capability fallbacks for a specific runtime, but must not leak back into shared `SKILL.md` or `references/policy.md`.

### Phase 4: Delegation And Review Execution

Prototype runtime support for `parallel_context_scan`, `implementation_plus_review`, and `human_gate` using the available runtime mechanisms. Unsupported runtimes should degrade to explicit guidance or inline second-pass review.

### Phase 5: Cost And Telemetry

Add optional telemetry or learned policy behavior only after repeated profile outcomes justify it. Cost accounting is adapter-owned and advisory unless a runtime adapter can measure it accurately.

## Launchable Tasks

### AO-008 - Add Manual Evaluation Scenarios

Status: Completed. The portable scenarios live in `plugins/adaptive-orchestration/skills/adaptive-orchestration/references/evaluation.md`.

Description: Create a small, portable evaluation reference with task prompts, expected profile fields, and pass/fail criteria for low-risk implementation, medium-risk review, ambiguous high-consequence work, failed verification reassessment, and unsupported runtime capability fallback.

Acceptance criteria:

- Evaluation scenarios cover each current example class plus at least one reassessment case.
- Expected outputs use only abstract `execution_profile` values from `references/policy.md`.
- The evaluation notes can be used in both Codex and Claude Code without provider-specific model names.

Verification:

- Run `git diff --check`.
- Manually compare each expected profile against `references/policy.md` and `references/examples.md`.

Dependencies: AO-007.

Files likely touched:

- `plugins/adaptive-orchestration/skills/adaptive-orchestration/references/evaluation.md`
- `plugins/adaptive-orchestration/skills/adaptive-orchestration/SKILL.md`
- `.context/topics/adaptive-orchestration/roadmap.md`
- `.context/tasks/current.md`

Estimated scope: Small.

### AO-009 - Define Runtime Adapter Contract

Status: Completed.

Description: Define the minimal portable contract for adapting an abstract `execution_profile` to runtime behavior. The contract should report applied, emulated, unsupported, and approval-required fields without requiring any specific provider.

Acceptance criteria:

- Adapter contract accepts an `execution_profile` and returns a runtime capability/application result.
- Unsupported capabilities degrade to guidance, inline review, user approval, or block according to `references/reassessment.md`.
- Shared core policy remains provider-neutral.

Verification:

- Run `git diff --check`.
- Check that shared `SKILL.md`, `references/policy.md`, and `references/reassessment.md` contain no provider-specific model names.

Dependencies: AO-008.

Files likely touched:

- `plugins/adaptive-orchestration/skills/adaptive-orchestration/references/provider-mapping.md`
- `plugins/adaptive-orchestration/skills/adaptive-orchestration/references/runtime-adapter-contract.md`
- `.context/tasks/current.md`

Estimated scope: Small to Medium.

### AO-010 - Add Provider Or Runtime Mapping Example

Status: Completed.

Description: Add the first runtime-owned mapping example for translating abstract tiers, reasoning effort, delegation, approval, and verification fields into a specific runtime's supported behavior.

Acceptance criteria:

- Mapping is clearly labeled runtime-specific and separated from shared core policy.
- Concrete provider names or flags, if used, appear only in the runtime-owned mapping file.
- Unsupported fields include explicit fallback behavior.

Verification:

- Run `git diff --check`.
- Search shared core files for leaked provider-specific model names or flags.

Dependencies: AO-009.

Files likely touched:

- Runtime-specific mapping file under a clearly separated adapter path.
- `plugins/adaptive-orchestration/skills/adaptive-orchestration/references/provider-mapping.md`
- `.context/tasks/current.md`

Estimated scope: Medium.

### AO-011 - Prototype Delegation Execution Policy

Status: Completed.

Description: Test how `parallel_context_scan`, `implementation_plus_review`, and `human_gate` can be executed or emulated in the available runtime while preserving the existing enforcement boundary.

Acceptance criteria:

- The prototype documents which delegation modes are directly supported, emulated, unsupported, or approval-required.
- `human_gate` requires approval before irreversible, destructive, credentialed, external, high-cost, public, or otherwise high-consequence side effects.
- Runtimes without subagent support have a documented inline review fallback.

Verification:

- Run the AO-008 evaluation scenarios that exercise delegation.
- Run `git diff --check`.

Dependencies: AO-009; AO-010 if the prototype targets a runtime-specific mapping.

Files likely touched:

- Runtime adapter or delegation reference files.
- `plugins/adaptive-orchestration/skills/adaptive-orchestration/references/reassessment.md`
- `.context/tasks/current.md`

Estimated scope: Medium.

### AO-012 - Add Model Switching Application Policy

Status: Completed.

Description: Define how a runtime should apply, emulate, or decline `model_tier` and `reasoning_effort` recommendations after an `execution_profile` is produced.

Acceptance criteria:

- The policy distinguishes recommendation, emulation, and direct runtime enforcement.
- Model switching failure does not invalidate the profile; it records the closest available behavior.
- Shared core files still use only abstract model tiers and reasoning effort values.

Verification:

- Run `git diff --check`.
- Search shared core files for leaked provider-specific model names or flags.

Dependencies: AO-009; AO-010 for a concrete runtime mapping.

Files likely touched:

- Runtime adapter or provider mapping files.
- `plugins/adaptive-orchestration/skills/adaptive-orchestration/references/provider-mapping.md`
- `.context/tasks/current.md`

Estimated scope: Small to Medium.

### AO-013 - Explore Optional Cost Accounting

Status: Completed.

Description: Decide whether optional cost estimates belong in adaptive orchestration and, if so, define a provider-adapter-only shape that does not make exact cost accounting mandatory for the core skill.

Acceptance criteria:

- Cost accounting remains optional and adapter-owned.
- The core policy does not select tiers solely by token budget or cost.
- Any cost output is labeled estimate unless measured by a runtime adapter.

Verification:

- Run `git diff --check`.
- Confirm `references/policy.md` keeps cost accounting out of required `execution_profile` fields.

Dependencies: AO-010 and enough repeated evaluation data to justify the extra policy surface.

Files likely touched:

- Runtime-specific mapping or telemetry reference files.
- `.context/tasks/deferred.md`

Estimated scope: Medium.

### AO-014 - Add Launch-Time Enforcement Contract

Status: Open.

Description: Define and implement the parent-launcher path that turns an abstract `execution_profile` into concrete task/session launch settings before a child agent starts.

Acceptance criteria:

- Adaptive orchestration can return a launch directive for a parent agent, CLI, UI task chip, scheduler, or wrapper that creates child tasks.
- Model tier and reasoning effort are mapped before child task creation when the launcher has controls and authority.
- Child prompts include the abstract profile, routed context boundary, verification requirements, escalation boundaries, and durable persistence expectations.
- Codex and Claude Code launch mappings are runtime-owned and contain any concrete model names, thinking values, effort flags, or task-chip details.
- If launch controls are unavailable, the launcher records recommendation-only or unavailable status and blocks or pauses when the fallback is inadequate for task risk.

Verification:

- Run `git diff --check`.
- Search shared core files for leaked concrete model names, runtime flags, endpoint names, account settings, and provider-specific values.
- Manually compare launch behavior with AO-009 runtime adapter status handling, AO-011 delegation policy, AO-012 model switching policy, AO-013 cost boundary, provider-mapping, and Claude Code current model/effort documentation.

Dependencies: AO-009 through AO-013.

Files likely touched:

- `plugins/adaptive-orchestration/skills/adaptive-orchestration/references/launch-contract.md`
- runtime launch mappings under `plugins/adaptive-orchestration/skills/adaptive-orchestration/references/runtime-mappings/`
- `.context/tasks/current.md`

Estimated scope: Medium.

## Recommended Next Test Target

Start with AO-014. The next high-level goal is moving adaptive orchestration from assessment-only behavior to launch-time enforcement for parent agents, Codex task creation, and Claude Code task-chip or agents-view creation.
