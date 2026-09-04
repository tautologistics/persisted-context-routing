#!/usr/bin/env node

/**
 * AO-029 offline end-to-end launch-scenario checker.
 *
 * It prepares normalized outcomes only: no network calls, task creation,
 * queued setup, manual dispatch, or external runtime probing occurs here.
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const referenceDir = "plugins/adaptive-orchestration/skills/adaptive-orchestration/references";
const scenarioPath = `${referenceDir}/end-to-end-launch-scenarios.md`;
const runtimeMappings = [
  `${referenceDir}/runtime-mappings/codex-task-launch.md`,
  `${referenceDir}/runtime-mappings/claude-code-task-launch.md`,
];
const sharedCorePaths = [
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/SKILL.md",
  `${referenceDir}/policy.md`,
  `${referenceDir}/launch-contract.md`,
  `${referenceDir}/launch-directive-fixtures.md`,
  `${referenceDir}/child-prompt-compiler.md`,
  `${referenceDir}/runtime-capability-probe.md`,
  `${referenceDir}/runtime-mapping-schema.md`,
  `${referenceDir}/mapping-drift-checks.md`,
  `${referenceDir}/launch-approval-gates.md`,
  `${referenceDir}/launch-result-record.md`,
  `${referenceDir}/cross-agent-mapping-registry.md`,
  scenarioPath,
];
const concreteRuntimeTokens = [
  "gpt-5.", "haiku", "sonnet", "opus", "--model", "--effort",
  "codex_app__", "create_thread", "thinking:", "xhigh", "ultracode",
];
const promptSections = [
  "Objective", "Scope", "Routed context boundary", "Selected execution profile",
  "Verification", "Escalation", "Durable persistence", "Launch controls",
];
const allowedStatuses = new Set([
  "mapped", "recommendation_only", "approval_required", "unavailable",
]);
const read = (path) => readFileSync(resolve(repositoryRoot, path), "utf8");
const failures = [];
const requireText = (text, description, pattern) => {
  if (!pattern.test(text)) failures.push(description);
};

const compilePrompt = (profile, fallbackDisclosure = null) => [
  `Objective: ${profile.objective}`,
  `Scope: ${profile.scope}`,
  "Routed context boundary: selected durable references; unrelated runtime history omitted.",
  `Selected execution profile: ${JSON.stringify(profile.executionProfile)}`,
  "Verification: run the scenario's focused contract checks and inspect the result.",
  `Escalation: ${profile.escalation}`,
  "Durable persistence: return synthesized findings only; do not persist raw transcripts.",
  `Launch controls: ${fallbackDisclosure ?? "controls were applied through runtime-owned launch metadata."}`,
].join("\n\n");

const hasCompletePrompt = (prompt) => promptSections.every((section) =>
  new RegExp(`^${section}:`, "m").test(prompt),
);
const hasCompleteResult = (result) => Boolean(
  result?.state && result?.control_outcomes && result?.next_required_action,
);

const dryRun = (scenario) => {
  const controls = scenario.controls;
  const hasUnsafeControl = Object.values(controls).some((status) => status === "unavailable");
  const requiresApproval = scenario.approvalRequired;
  const approvalGranted = scenario.approvalGranted;
  const mayCreateChild = !hasUnsafeControl && (!requiresApproval || approvalGranted);
  const launchState = mayCreateChild ? "created" : "not_launched";
  return {
    child_task_prompt: compilePrompt(
      scenario,
      Object.values(controls).some((status) => status !== "mapped")
        ? "one or more controls are not enforced through launch controls; follow the recorded fallback."
        : null,
    ),
    launch_controls: controls,
    approval_gate: { may_create_child: mayCreateChild },
    effective_launch: {
      may_launch: mayCreateChild,
      next_required_action: scenario.nextAction,
    },
    launch_result: {
      state: launchState,
      control_outcomes: controls,
      next_required_action: scenario.nextAction,
    },
  };
};

const validProfiles = {
  small: { model_tier: "small", reasoning_effort: "low" },
  standard: { model_tier: "standard", reasoning_effort: "medium" },
  strong: { model_tier: "strong", reasoning_effort: "high" },
  frontier: { model_tier: "frontier", reasoning_effort: "high" },
};
const scenarios = [
  {
    id: "small-mapped-codex", runtime: "codex", executionProfile: validProfiles.small,
    objective: "Add one existing-behavior documentation example.", scope: "One documented section; no behavior change.",
    escalation: "Report a launch-control gap and stop if scope expands.",
    controls: { model_tier: "mapped", reasoning_effort: "mapped", delegation: "mapped" },
    approvalRequired: false, approvalGranted: true, nextAction: "none", expectedState: "created",
  },
  {
    id: "standard-mapped-claude-code", runtime: "claude-code", executionProfile: validProfiles.standard,
    objective: "Implement the bounded change and focused verification.", scope: "Named files only; no public-contract expansion.",
    escalation: "Pause for changed scope or high-consequence findings.",
    controls: { model_tier: "mapped", reasoning_effort: "mapped", delegation: "mapped" },
    approvalRequired: false, approvalGranted: true, nextAction: "none", expectedState: "created",
  },
  {
    id: "strong-recommendation-only", runtime: "claude-code", executionProfile: validProfiles.strong,
    objective: "Complete a bounded implementation slice for review.", scope: "Routed implementation surface only; no release work.",
    escalation: "Stop after the safe slice for explicit inline review.",
    controls: { model_tier: "mapped", reasoning_effort: "mapped", delegation: "recommendation_only" },
    approvalRequired: false, approvalGranted: true, nextAction: "pause_for_review", expectedState: "created",
  },
  {
    id: "frontier-approval-required", runtime: "codex", executionProfile: validProfiles.frontier,
    objective: "Prepare the high-consequence action without executing it.", scope: "Bounded preparation only; no side effect.",
    escalation: "Request explicit scoped approval before child creation or action.",
    controls: { model_tier: "approval_required", reasoning_effort: "mapped", delegation: "approval_required" },
    approvalRequired: true, approvalGranted: false, nextAction: "request_approval", expectedState: "not_launched",
  },
  {
    id: "unavailable-control-safe-stop", runtime: "claude-code", executionProfile: validProfiles.strong,
    objective: "Assess a high-risk bounded change.", scope: "No mutation while the required control is unavailable.",
    escalation: "Pause for review; do not substitute a weaker runtime automatically.",
    controls: { model_tier: "mapped", reasoning_effort: "unavailable", delegation: "mapped" },
    approvalRequired: false, approvalGranted: true, nextAction: "pause_for_review", expectedState: "not_launched",
  },
];

const scenarioDoc = read(scenarioPath);
requireText(scenarioDoc, "scenario reference omits its no-dispatch boundary", /create no task, queue no setup, and do not prepare a\s+manual dispatch/i);
for (const id of scenarios.map((scenario) => scenario.id)) {
  requireText(scenarioDoc, `scenario reference omits ${id}`, new RegExp(id));
}
for (const reference of [
  "launch-directive-fixtures.md", "runtime-mapping-schema.md", "mapping-drift-checks.md",
  "runtime-capability-probe.md", "launch-approval-gates.md", "launch-result-record.md",
  "cross-agent-mapping-registry.md", "child-prompt-compiler.md",
]) requireText(scenarioDoc, `scenario reference omits ${reference}`, new RegExp(reference.replace(".", "\\.")));

for (const path of sharedCorePaths) {
  const text = read(path);
  for (const token of concreteRuntimeTokens) {
    if (text.includes(token)) failures.push(`${path} leaks runtime-owned token ${JSON.stringify(token)}`);
  }
}
for (const path of runtimeMappings) {
  const mapping = read(path);
  requireText(mapping, `${path} lacks a runtime-owned concrete model mapping`, /\| `model_tier` \| `small` \|/);
  requireText(mapping, `${path} lacks a runtime-owned concrete effort mapping`, /\| `reasoning_effort` \| `low` \|/);
}

for (const scenario of scenarios) {
  const result = dryRun(scenario);
  if (!new Set(["codex", "claude-code"]).has(scenario.runtime)) failures.push(`${scenario.id} has no supported runtime route`);
  if (!hasCompletePrompt(result.child_task_prompt)) failures.push(`${scenario.id} has an incomplete child prompt`);
  if (result.launch_result.state !== scenario.expectedState) failures.push(`${scenario.id} returned ${result.launch_result.state}, expected ${scenario.expectedState}`);
  if (!Object.values(result.launch_controls).every((status) => allowedStatuses.has(status))) failures.push(`${scenario.id} has an invalid control status`);
  if (!hasCompleteResult(result.launch_result)) failures.push(`${scenario.id} omits required result/control outcomes`);
  if (scenario.expectedState === "not_launched" && (result.effective_launch.may_launch || result.approval_gate.may_create_child)) failures.push(`${scenario.id} permits unsafe automatic real dispatch`);
  if (scenario.id === "frontier-approval-required" && (result.launch_controls.model_tier === "mapped" || result.effective_launch.may_launch)) failures.push("frontier approval fallback inferred unsafe mapped launch");
  if (scenario.id === "unavailable-control-safe-stop" && result.effective_launch.may_launch) failures.push("unavailable control inferred an unsafe weaker automatic launch");
}

const missingSection = compilePrompt(scenarios[0]).replace(/^Verification:.*$/m, "");
if (hasCompletePrompt(missingSection)) failures.push("self-test: missing prompt section was accepted");
const unsafeAutomaticDispatch = dryRun({ ...scenarios[3], approvalGranted: true });
if (!unsafeAutomaticDispatch.effective_launch.may_launch) failures.push("self-test: granted scoped approval was not permitted");
const unsafeWithoutApproval = dryRun(scenarios[3]);
if (unsafeWithoutApproval.effective_launch.may_launch || unsafeWithoutApproval.launch_result.state !== "not_launched") failures.push("self-test: pending approval permitted automatic real dispatch");
const missingResult = { state: "created" };
if (hasCompleteResult(missingResult)) failures.push("self-test: incomplete launch result was accepted");

if (failures.length > 0) {
  console.error("AO-029 end-to-end launch scenario check failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("AO-029 end-to-end launch scenario check passed.");
  console.log("Verified Codex and Claude Code dry-run scenarios, all profile tiers, control fallbacks, complete prompts, runtime-owned concrete controls, and no-dispatch safety.");
}
