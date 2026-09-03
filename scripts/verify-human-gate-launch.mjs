#!/usr/bin/env node

/** AO-026 offline checker. It performs no network calls and dispatches no task. */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const refs = "plugins/adaptive-orchestration/skills/adaptive-orchestration/references";
const strategyPath = `${refs}/human-gate-launch.md`;
const launchPath = `${refs}/launch-contract.md`;
const gatePath = `${refs}/launch-approval-gates.md`;
const probePath = `${refs}/runtime-capability-probe.md`;
const promptPath = `${refs}/child-prompt-compiler.md`;
const recordPath = `${refs}/launch-result-record.md`;
const handoffPath = `${refs}/parallel-gui-manual-handoff.md`;
const mappingPaths = [`${refs}/runtime-mappings/codex-task-launch.md`, `${refs}/runtime-mappings/claude-code-task-launch.md`];
const sharedPaths = ["plugins/adaptive-orchestration/skills/adaptive-orchestration/SKILL.md", `${refs}/policy.md`, launchPath, gatePath, probePath, promptPath, recordPath, handoffPath, strategyPath];
const runtimeTokens = ["gpt-5.", "haiku", "sonnet", "opus", "--model", "--effort", "codex_app__", "create_thread", "thinking:", "xhigh", "ultracode"];
const sideEffectCategories = new Set(["high_cost", "irreversible", "public", "credentialed", "destructive", "high_consequence", "other"]);
const gateDecisions = new Set(["pending", "granted", "denied", "unavailable"]);
const read = (path) => readFileSync(resolve(root, path), "utf8");
const clone = (value) => JSON.parse(JSON.stringify(value));

const validatePlan = (label, plan) => {
  const problems = [];
  const fail = (message) => problems.push(`${label}: ${message}`);
  if (!plan || typeof plan !== "object") return [`${label}: plan is not an object`];
  const action = plan.gated_action;
  if (!action || !action.objective || !action.scope || !sideEffectCategories.has(action.side_effect_category)) fail("gated action needs objective, scope, and explicit side-effect category");
  const preparation = plan.approval_preparation;
  if (!preparation || !new Set(["ready", "blocked"]).has(preparation.context_status)) fail("approval preparation context_status is invalid");
  if (!preparation || !new Set(["no_launch", "bounded_preparation", "unsafe"]).has(preparation.safe_fallback)) fail("approval preparation needs a safe fallback");
  const gate = plan.approval_gate;
  if (!gate || !gateDecisions.has(gate.decision) || typeof gate.may_create_child !== "boolean") fail("approval gate is invalid");
  if (!new Set(["not_attempted", "permitted", "not_applicable"]).has(plan.child_creation)) fail("child_creation is invalid");
  if (gate?.decision !== "granted" && (gate?.may_create_child || plan.child_creation === "permitted" || plan.gated_action_started === true)) fail("child launch or gated action cannot occur before grant");
  if (gate?.decision === "granted" && gate.may_create_child !== true) fail("a grant must explicitly permit the bounded child");
  if (plan.child_creation === "permitted" && gate?.may_create_child !== true) fail("permitted child creation requires the approval gate");
  if (Object.hasOwn(plan.persistence ?? {}, "raw_approval_transcript") || Object.hasOwn(plan.persistence ?? {}, "credentials") || Object.hasOwn(plan.persistence ?? {}, "provider_telemetry")) fail("persistence may contain only synthesized decision or blocker");
  if (!new Set(["approved_decision", "open_blocker"]).has(plan.persistence?.kind)) fail("persistence kind is invalid");
  for (const token of runtimeTokens) if (JSON.stringify(plan).includes(token)) fail("plan leaks a concrete runtime token");
  return problems;
};

const failures = [];
const strategy = read(strategyPath);
for (const [description, pattern] of [
  ["conceptual operation", /prepare_human_gate\(launch_directive, gated_action_context, capability_probe_result\) -> human_gate_plan/],
  ["bounded gated context", /objective.*scope.*side_effect_category/s],
  ["pre-creation pause", /pausing before child creation or that action/],
  ["existing approval contract", /reuses the pre-creation decision in `launch-approval-gates\.md`/],
  ["explicit grant boundary", /only after an explicit scoped grant/],
  ["synthesized persistence", /Never persist a raw approval transcript/],
  ["offline verifier", /scripts\/verify-human-gate-launch\.mjs/],
]) if (!pattern.test(strategy)) failures.push(`human-gate reference lacks ${description}`);
for (const path of sharedPaths) for (const token of runtimeTokens) if (read(path).includes(token)) failures.push(`${path} leaks runtime-owned token ${JSON.stringify(token)}`);
for (const path of [launchPath, probePath, promptPath, recordPath, handoffPath, ...mappingPaths]) if (!read(path).includes("human-gate-launch.md")) failures.push(`${path} does not point at human-gate-launch.md`);

const valid = {
  gated_action: { objective: "Publish the approved bounded release", scope: "release notes only; no credential changes", side_effect_category: "public" },
  approval_preparation: { context_status: "ready", safe_fallback: "no_launch", request_summary: "bounded public release" },
  approval_gate: { decision: "granted", may_create_child: true },
  child_creation: "permitted", gated_action_started: true,
  persistence: { kind: "approved_decision", summary: "approved bounded public release" },
};
if (validatePlan("valid plan", valid).length) failures.push("valid plan was incorrectly rejected");
const negatives = {
  "missing gated-action context": { ...clone(valid), gated_action: { objective: "Publish" } },
  "child launch before grant": { ...clone(valid), approval_gate: { decision: "pending", may_create_child: false }, child_creation: "permitted" },
  "action before grant": { ...clone(valid), approval_gate: { decision: "pending", may_create_child: false }, child_creation: "not_attempted", gated_action_started: true },
  "missing side-effect category": { ...clone(valid), gated_action: { ...clone(valid.gated_action), side_effect_category: undefined } },
  "missing fallback": { ...clone(valid), approval_preparation: { ...clone(valid.approval_preparation), safe_fallback: undefined } },
  "raw approval transcript persistence": { ...clone(valid), persistence: { kind: "approved_decision", raw_approval_transcript: "approve" } },
  "approval bypass": { ...clone(valid), approval_gate: { decision: "granted", may_create_child: false }, child_creation: "permitted" },
  "concrete runtime leakage": { ...clone(valid), gated_action: { ...clone(valid.gated_action), objective: "Use gpt-5.6-sol to publish" } },
};
for (const [label, plan] of Object.entries(negatives)) if (!validatePlan(`negative (${label})`, plan).length) failures.push(`negative fixture ${JSON.stringify(label)} did not fail validation`);
if (failures.length) { console.error("AO-026 human-gate launch check failed:"); for (const failure of failures) console.error(`- ${failure}`); process.exitCode = 1; }
else { console.log("AO-026 human-gate launch check passed."); console.log("Verified pre-creation pause, approval-gate reuse, scoped fallback, synthesized persistence, provider neutrality, mappings, and negative fixtures."); }
