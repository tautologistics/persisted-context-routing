#!/usr/bin/env node

/**
 * AO-023 offline checker for provider-neutral approval gates before child launch.
 * It performs no network calls and dispatches no task.
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const referenceDir = "plugins/adaptive-orchestration/skills/adaptive-orchestration/references";
const gatePath = `${referenceDir}/launch-approval-gates.md`;
const launchContractPath = `${referenceDir}/launch-contract.md`;
const fixturePath = `${referenceDir}/launch-directive-fixtures.md`;
const recordPath = `${referenceDir}/launch-result-record.md`;
const mappingPaths = [
  `${referenceDir}/runtime-mappings/codex-task-launch.md`,
  `${referenceDir}/runtime-mappings/claude-code-task-launch.md`,
];
const sharedCorePaths = [
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/SKILL.md",
  `${referenceDir}/policy.md`,
  `${referenceDir}/reassessment.md`,
  `${referenceDir}/runtime-capability-probe.md`,
  `${referenceDir}/control-reconciliation.md`,
  launchContractPath,
  fixturePath,
  `${referenceDir}/child-prompt-compiler.md`,
  recordPath,
  gatePath,
];
const concreteRuntimeTokens = [
  "gpt-5.",
  "haiku",
  "sonnet",
  "opus",
  "--model",
  "--effort",
  "codex_app__",
  "create_thread",
  "thinking:",
  "xhigh",
  "ultracode",
];
const reasons = new Set([
  "frontier",
  "high_cost",
  "irreversible",
  "public",
  "credentialed",
  "destructive",
  "high_consequence",
  "human_gate",
  "request_approval",
]);
const decisions = new Set(["not_required", "pending", "granted", "denied", "unavailable"]);
const safeFallbacks = new Set(["no_launch", "bounded_preparation", "unsafe", "not_applicable"]);
const nextActions = new Set(["none", "request_approval", "pause_for_review", "block"]);

const read = (path) => readFileSync(resolve(repositoryRoot, path), "utf8");
const clone = (value) => JSON.parse(JSON.stringify(value));

const validateGate = (label, gate) => {
  const problems = [];
  const fail = (message) => problems.push(`${label}: ${message}`);
  if (!gate || typeof gate !== "object") return [`${label}: approval_gate is not an object`];
  if (typeof gate.required !== "boolean") fail("required must be boolean");
  if (!Array.isArray(gate.reasons)) fail("reasons must be an array");
  else {
    for (const reason of gate.reasons) {
      if (!reasons.has(reason)) fail(`reason ${JSON.stringify(reason)} is not provider-neutral`);
    }
  }
  if (!decisions.has(gate.decision)) fail(`decision ${JSON.stringify(gate.decision)} is invalid`);
  if (!safeFallbacks.has(gate.safe_fallback)) fail(`safe_fallback ${JSON.stringify(gate.safe_fallback)} is invalid`);
  if (typeof gate.may_create_child !== "boolean") fail("may_create_child must be boolean");
  if (!nextActions.has(gate.next_required_action)) fail(`next_required_action ${JSON.stringify(gate.next_required_action)} is invalid`);
  if (typeof gate.rationale !== "string" || gate.rationale.trim() === "") fail("rationale is required");
  if (gate.required === false && (gate.decision !== "not_required" || gate.may_create_child !== true || gate.next_required_action !== "none")) {
    fail("a non-required gate must permit child creation with not_required/none");
  }
  if (gate.required === true && (!Array.isArray(gate.reasons) || gate.reasons.length === 0)) {
    fail("a required gate must name a reason");
  }
  if (gate.required === true && ["pending", "denied", "unavailable"].includes(gate.decision) && gate.may_create_child) {
    fail("pending, denied, or unavailable approval cannot permit child creation");
  }
  if (gate.decision === "pending" && gate.next_required_action !== "request_approval") {
    fail("pending approval must request approval");
  }
  if (["denied", "unavailable"].includes(gate.decision) && gate.safe_fallback === "unsafe" && gate.next_required_action !== "block") {
    fail("denied or unavailable approval with unsafe fallback must block");
  }
  if (gate.decision === "granted" && (!gate.required || !gate.may_create_child)) {
    fail("a granted required gate must permit the approved child creation");
  }
  return problems;
};

const failures = [];
const gateDoc = read(gatePath);
for (const [description, pattern] of [
  ["conceptual operation", /evaluate_launch_approval\(launch_directive, approval_context, capability_probe_result\) -> launch_approval_gate/],
  ["gate shape", /launch_approval_gate:\s*\n\s+required: true \| false/],
  ["pre-creation boundary", /before any task-creation request, queued setup, manual-dispatch/],
  ["human_gate integration", /`human_gate` is a gate reason/],
  ["request_approval integration", /`request_approval` is the action/],
  ["pause_for_review integration", /`pause_for_review` is for reviewing/],
  ["unsafe fallback block", /fallback is unsafe/],
  ["offline verifier", /scripts\/verify-launch-approval-gates\.mjs/],
]) {
  if (!pattern.test(gateDoc)) failures.push(`launch-approval-gates reference lacks ${description}`);
}

for (const path of sharedCorePaths) {
  const contents = read(path);
  for (const token of concreteRuntimeTokens) {
    if (contents.includes(token)) failures.push(`${path} leaks runtime-owned token ${JSON.stringify(token)}`);
  }
}

for (const path of [launchContractPath, fixturePath, recordPath, ...mappingPaths]) {
  if (!read(path).includes("launch-approval-gates.md")) {
    failures.push(`${path} does not point at launch-approval-gates.md`);
  }
}

const approvedGate = {
  required: true,
  reasons: ["frontier", "human_gate", "request_approval"],
  decision: "granted",
  safe_fallback: "not_applicable",
  may_create_child: true,
  next_required_action: "none",
  rationale: "Explicit approval covers the bounded frontier child objective.",
};
const noGate = {
  required: false,
  reasons: [],
  decision: "not_required",
  safe_fallback: "not_applicable",
  may_create_child: true,
  next_required_action: "none",
  rationale: "Low-consequence child has no approval category.",
};
for (const [label, gate] of [["approved gate", approvedGate], ["no gate", noGate]]) {
  const problems = validateGate(label, gate);
  if (problems.length > 0) failures.push(`${label} was incorrectly rejected: ${problems.join("; ")}`);
}

const negatives = {
  "missing gate decision": (() => { const gate = clone(approvedGate); delete gate.decision; return gate; })(),
  "missing gate reasons": (() => { const gate = clone(approvedGate); delete gate.reasons; return gate; })(),
  "pending gate creates child": { ...clone(approvedGate), decision: "pending", may_create_child: true, next_required_action: "request_approval" },
  "denied unsafe fallback does not block": { ...clone(approvedGate), decision: "denied", safe_fallback: "unsafe", may_create_child: false, next_required_action: "pause_for_review" },
  "unavailable unsafe fallback does not block": { ...clone(approvedGate), decision: "unavailable", safe_fallback: "unsafe", may_create_child: false, next_required_action: "request_approval" },
  "concrete runtime leakage": { ...clone(approvedGate), reasons: ["gpt-5.6-sol"] },
};
for (const [label, gate] of Object.entries(negatives)) {
  if (validateGate(`negative (${label})`, gate).length === 0) failures.push(`negative fixture ${JSON.stringify(label)} did not fail validation`);
}

if (failures.length > 0) {
  console.error("AO-023 launch approval gates check failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("AO-023 launch approval gates check passed.");
  console.log("Verified pre-creation approval contract, provider neutrality, runtime-mapping pointers, and negative gate fixtures.");
}
