# Assessment Examples

Use these compact examples to calibrate `execution_profile` selection against `references/policy.md`. They are illustrative policy tests, not transcripts. They intentionally use abstract model tiers and persist only synthesized durable outcomes.

## Low-Consequence Implementation

```yaml
task_descriptor:
  objective: Add a short README example for an existing command-line flag.
  scope: Documentation in one package.
  anchors:
    - README.md
    - docs/usage.md
  constraints:
    - Preserve existing command behavior.
    - Keep the example portable across supported runtimes.
  output_intent: implementation
  context_budget: minimal
context_manifest:
  summary: Existing docs describe the command and option table; no active decisions or blockers affect this example.
  selected_references:
    - README.md: command overview and style.
    - docs/usage.md: option details.
  omitted_context: Source implementation skipped because the task only documents an already supported flag.
execution_profile:
  task_class: implementation
  complexity: low
  consequence: low
  ambiguity: low
  model_tier: small
  reasoning_effort: low
  delegation: none
  context_policy: minimal_manifest
  verification_policy: smoke
  escalation_policy: continue
  persistence_policy: durable_updates_only
persistence_behavior:
  persist:
    - action: README and usage docs now include the flag example, if that fact affects future task routing.
  discard:
    - exploratory transcript
    - routine command output
    - draft wording alternatives
```

## Medium-Consequence Code Review

```yaml
task_descriptor:
  objective: Review a pull request that changes context routing and updates tests.
  scope: Review only; do not modify source unless separately asked.
  anchors:
    - pull request diff
    - plugins/project-context/skills/project-context/SKILL.md
    - tests/context-routing
  constraints:
    - Preserve Codex and Claude Code compatibility.
    - Focus findings on bugs, regressions, and missing tests.
  output_intent: review
  context_budget: routed
context_manifest:
  summary: Active decisions require minimum sufficient context, synthesized persistence, and portable shared skill behavior.
  selected_references:
    - .context/decisions.md: active portability and responsibility-boundary decisions.
    - .context/topics/plugin-marketplace.md: compatibility constraints.
    - referenced tests: expected routing behavior.
  omitted_context: Marketplace publishing notes skipped because the pull request does not change manifests.
execution_profile:
  task_class: review
  complexity: medium
  consequence: medium
  ambiguity: medium
  model_tier: standard
  reasoning_effort: medium
  delegation: none
  context_policy: routed_files
  verification_policy: focused_checks
  escalation_policy: continue
  persistence_policy: durable_updates_only
persistence_behavior:
  persist:
    - finding: durable review discovery only if it changes future routing, policy, or known-risk context.
    - issue: confirmed compatibility regression or missing verification that remains after the review.
  discard:
    - raw review notes
    - per-file scratch analysis
    - transcript excerpts
```

## High-Consequence Ambiguous Work

```yaml
task_descriptor:
  objective: Change the persistence policy for project context updates across all supported agents.
  scope: Shared policy, examples, and compatibility documentation.
  anchors:
    - plugins/project-context/skills/project-context/references/context-lifecycle.md
    - plugins/adaptive-orchestration/skills/adaptive-orchestration/references/project-context-handoff.md
    - .context/decisions.md
  constraints:
    - Do not log raw transcripts as durable context.
    - Preserve portable behavior across Codex and Claude Code.
    - Avoid irreversible or public-release side effects without approval.
  output_intent: planning
  context_budget: expandable with justification
context_manifest:
  summary: Existing decisions separate durable context ownership from execution orchestration; persistence is limited to synthesized decisions, findings, issues, actions, non-goals, current-state changes, and open questions.
  selected_references:
    - .context/decisions.md: active responsibility and abstract-profile decisions.
    - project-context context lifecycle reference: durable knowledge and synthesis rules.
    - adaptive orchestration handoff reference: persistence handoff boundary.
  contradictions:
    - User request is broad enough to change shared policy, but the exact policy change is not specified.
  omitted_context: Provider mapping details skipped because the proposed change is not runtime-specific.
execution_profile:
  task_class: planning
  complexity: high
  consequence: high
  ambiguity: high
  model_tier: strong
  reasoning_effort: high
  delegation: implementation_plus_review
  context_policy: isolated_exploration
  verification_policy: independent_review
  escalation_policy: ask_clarifying_question
  persistence_policy: durable_updates_only
persistence_behavior:
  persist:
    - question: the specific persistence-policy change requested and its intended blast radius.
    - decision: only after the user resolves the ambiguity and the policy change is accepted.
    - issue: any confirmed conflict between portability and the requested persistence behavior.
  discard:
    - raw transcript logs
    - exploratory comparisons
    - provider telemetry or runtime-specific model details
```
