#!/usr/bin/env node

/**
 * AO-024 offline checker for the provider-neutral parallel context-scan launch
 * strategy. It performs no network calls and dispatches no task.
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const referenceDir = "plugins/adaptive-orchestration/skills/adaptive-orchestration/references";
const strategyPath = `${referenceDir}/parallel-context-scan-launch.md`;
const launchContractPath = `${referenceDir}/launch-contract.md`;
const handoffPath = `${referenceDir}/parallel-gui-manual-handoff.md`;
const recordPath = `${referenceDir}/launch-result-record.md`;
const mappingPaths = [
  `${referenceDir}/runtime-mappings/codex-task-launch.md`,
  `${referenceDir}/runtime-mappings/claude-code-task-launch.md`,
];
const sharedCorePaths = [
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/SKILL.md",
  `${referenceDir}/policy.md`,
  `${referenceDir}/runtime-adapter-contract.md`,
  `${referenceDir}/runtime-capability-probe.md`,
  launchContractPath,
  handoffPath,
  recordPath,
  strategyPath,
];
const concreteRuntimeTokens = [
  "gpt-5.", "haiku", "sonnet", "opus", "--model", "--effort",
  "codex_app__", "create_thread", "thinking:", "xhigh", "ultracode",
];
const modes = new Set(["parallel", "sequential"]);
const statuses = new Set(["pending", "collected", "reconciled", "blocked"]);

const read = (path) => readFileSync(resolve(repositoryRoot, path), "utf8");
const clone = (value) => JSON.parse(JSON.stringify(value));

const validatePlan = (label, plan) => {
  const problems = [];
  const fail = (message) => problems.push(`${label}: ${message}`);
  if (!plan || typeof plan !== "object") return [`${label}: plan is not an object`];
  if (!modes.has(plan.execution_mode)) fail("execution_mode must be parallel or sequential");
  if (!Array.isArray(plan.children) || plan.children.length === 0) fail("children must be a nonempty array");
  else for (const child of plan.children) {
    if (!child || typeof child !== "object") { fail("child must be an object"); continue; }
    if (child.scope_kind !== "independent_read_only") fail("child scope_kind must be independent_read_only");
    if (!Array.isArray(child.context_manifest) || child.context_manifest.length === 0) fail("child needs a bounded context_manifest");
    if (!Array.isArray(child.expected_output) || child.expected_output.length === 0) fail("child needs an expected_output shape");
    if (child.may_write !== false) fail("child may_write must be false");
    if (child.may_conclude !== false) fail("child may_conclude must be false");
    if (child.approval_gate_may_create_child !== true) fail("child approval gate must permit dispatch");
  }
  if (!statuses.has(plan.reconciliation_status)) fail("reconciliation_status is invalid");
  if (plan.reconciliation_status !== "reconciled" && plan.may_write_or_conclude !== false) {
    fail("unreconciled output must forbid writes and conclusions");
  }
  if (plan.execution_mode === "sequential" && plan.fallback_reason !== "latency_only") {
    fail("sequential fallback is valid only when latency is the sole loss");
  }
  return problems;
};

const failures = [];
const strategy = read(strategyPath);
for (const [description, pattern] of [
  ["conceptual operation", /adaptive-orchestration\.prepare_parallel_context_scan\(launch_directive, child_scopes, capability_probe_result\) -> parallel_context_scan_plan/],
  ["read-only independent boundary", /independent, read-only/],
  ["bounded manifest and output shape", /bounded context manifest[\s\S]*?expected output shape/],
  ["parent reconciliation gate", /before any write, conclusion, merge, public action, or dependent side effect/],
  ["sequential latency-only fallback", /only latency is lost/],
  ["approval-gate boundary", /approval_gate\.may_create_child.*true/],
  ["offline verifier", /scripts\/verify-parallel-context-scan-launch\.mjs/],
]) {
  if (!pattern.test(strategy)) failures.push(`parallel context-scan reference lacks ${description}`);
}

for (const path of sharedCorePaths) {
  const contents = read(path);
  for (const token of concreteRuntimeTokens) {
    if (contents.includes(token)) failures.push(`${path} leaks runtime-owned token ${JSON.stringify(token)}`);
  }
}

for (const path of [launchContractPath, handoffPath, recordPath, ...mappingPaths]) {
  if (!read(path).includes("parallel-context-scan-launch.md")) {
    failures.push(`${path} does not point at parallel-context-scan-launch.md`);
  }
}

const validPlan = {
  execution_mode: "parallel",
  children: [
    { scope_kind: "independent_read_only", context_manifest: ["policy"], expected_output: ["findings"], may_write: false, may_conclude: false, approval_gate_may_create_child: true },
    { scope_kind: "independent_read_only", context_manifest: ["mapping"], expected_output: ["findings"], may_write: false, may_conclude: false, approval_gate_may_create_child: true },
  ],
  reconciliation_status: "reconciled",
  may_write_or_conclude: true,
};
if (validatePlan("valid plan", validPlan).length > 0) failures.push("valid plan was incorrectly rejected");

const negatives = {
  "dependent child scope": { ...clone(validPlan), children: [{ ...clone(validPlan.children[0]), scope_kind: "dependent_read_only" }] },
  "write-capable child": { ...clone(validPlan), children: [{ ...clone(validPlan.children[0]), may_write: true }] },
  "conclusion-capable child": { ...clone(validPlan), children: [{ ...clone(validPlan.children[0]), may_conclude: true }] },
  "missing bounded manifest": { ...clone(validPlan), children: [{ ...clone(validPlan.children[0]), context_manifest: [] }] },
  "missing output shape": { ...clone(validPlan), children: [{ ...clone(validPlan.children[0]), expected_output: [] }] },
  "unreconciled conclusion": { ...clone(validPlan), reconciliation_status: "collected", may_write_or_conclude: true },
  "unsafe sequential fallback": { ...clone(validPlan), execution_mode: "sequential", fallback_reason: "missing_parallel_support" },
  "approval bypass": { ...clone(validPlan), children: [{ ...clone(validPlan.children[0]), approval_gate_may_create_child: false }] },
};
for (const [label, plan] of Object.entries(negatives)) {
  if (validatePlan(`negative (${label})`, plan).length === 0) failures.push(`negative fixture ${JSON.stringify(label)} did not fail validation`);
}

if (failures.length > 0) {
  console.error("AO-024 parallel context-scan launch check failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("AO-024 parallel context-scan launch check passed.");
  console.log("Verified read-only child boundaries, reconciliation gating, approval integration, provider neutrality, mappings, and negative fixtures.");
}
