#!/usr/bin/env node

/** AO-025 offline checker. It performs no network calls and dispatches no task. */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const refs = "plugins/adaptive-orchestration/skills/adaptive-orchestration/references";
const strategyPath = `${refs}/implementation-plus-review-launch.md`;
const launchPath = `${refs}/launch-contract.md`;
const handoffPath = `${refs}/parallel-gui-manual-handoff.md`;
const recordPath = `${refs}/launch-result-record.md`;
const mappingPaths = [`${refs}/runtime-mappings/codex-task-launch.md`, `${refs}/runtime-mappings/claude-code-task-launch.md`];
const sharedPaths = ["plugins/adaptive-orchestration/skills/adaptive-orchestration/SKILL.md", `${refs}/policy.md`, `${refs}/runtime-capability-probe.md`, launchPath, handoffPath, recordPath, strategyPath];
const runtimeTokens = ["gpt-5.", "haiku", "sonnet", "opus", "--model", "--effort", "codex_app__", "create_thread", "thinking:", "xhigh", "ultracode"];
const statuses = new Set(["pending", "completed", "blocked", "not_applicable"]);
const reconciliation = new Set(["pending", "reconciled", "blocked"]);
const read = (path) => readFileSync(resolve(root, path), "utf8");
const clone = (value) => JSON.parse(JSON.stringify(value));

const validatePlan = (label, plan) => {
  const problems = [];
  const fail = (message) => problems.push(`${label}: ${message}`);
  if (!plan || typeof plan !== "object") return [`${label}: plan is not an object`];
  if (!new Set(["separate_reviewer", "inline_second_pass"]).has(plan.execution_mode)) fail("execution_mode is invalid");
  for (const [name, role] of [["implementer", "implementer"]]) {
    const child = plan[name];
    if (!child || child.role !== role) { fail(`${name} role is invalid`); continue; }
    if (!child.profile) fail(`${name} needs its own profile`);
    if (!child.child_prompt) fail(`${name} needs a compiled prompt`);
    if (child.approval_gate_may_create_child !== true) fail(`${name} approval gate must permit dispatch`);
    if (!statuses.has(child.launch_status) || child.launch_status === "not_applicable") fail(`${name} launch status is invalid`);
  }
  if (!reconciliation.has(plan.implementation_reconciliation?.status)) fail("implementation reconciliation is invalid");
  if (plan.implementation_reconciliation?.status === "reconciled" && plan.implementer?.launch_status !== "completed") {
    fail("implementation reconciliation requires a completed implementer");
  }
  const reviewer = plan.reviewer;
  if (!reviewer) fail("reviewer is required");
  else if (plan.execution_mode === "separate_reviewer") {
    if (reviewer.role !== "separate_reviewer") fail("reviewer must be separate");
    if (plan.implementation_reconciliation.status !== "reconciled") fail("reviewer cannot begin before implementation reconciliation");
    if (!plan.implementation_reconciliation.bounded_review_input) fail("reviewer needs bounded review input");
    if (!reviewer.profile || !reviewer.child_prompt) fail("reviewer needs its own profile and prompt");
    if (reviewer.may_write !== false) fail("reviewer must be read-only");
    if (reviewer.approval_gate_may_create_child !== true) fail("reviewer approval gate must permit dispatch");
    if (!statuses.has(reviewer.launch_status) || reviewer.launch_status === "not_applicable") fail("reviewer launch status is invalid");
  } else {
    if (reviewer.role !== "inline_second_pass" || reviewer.child_prompt !== "omitted" || reviewer.launch_status !== "not_applicable") fail("inline fallback must be explicit");
  }
  if (!reconciliation.has(plan.review_reconciliation?.status)) fail("review reconciliation is invalid");
  if (plan.review_reconciliation?.required_before_side_effect && plan.review_reconciliation.status !== "reconciled" && plan.parent_may_commit_merge_or_push !== false) fail("unreconciled review must block commit, merge, and push");
  return problems;
};

const failures = [];
const strategy = read(strategyPath);
for (const [description, pattern] of [
  ["conceptual operation", /prepare_implementation_plus_review\(launch_directive, implementation_scope, capability_probe_result\) -> implementation_plus_review_plan/],
  ["separate reviewer profile and prompt", /its own compiled prompt/],
  ["implementation reconciliation before review", /Before launching the reviewer, the parent reconciles the implementation output/],
  ["review reconciliation side-effect gate", /before commit, merge, push, release, public action, or any other dependent side effect/],
  ["explicit inline fallback", /execution_mode: inline_second_pass/],
  ["approval boundary", /separately before creating either child/],
  ["offline verifier", /scripts\/verify-implementation-plus-review-launch\.mjs/],
]) if (!pattern.test(strategy)) failures.push(`implementation-plus-review reference lacks ${description}`);
for (const path of sharedPaths) for (const token of runtimeTokens) if (read(path).includes(token)) failures.push(`${path} leaks runtime-owned token ${JSON.stringify(token)}`);
for (const path of [launchPath, handoffPath, recordPath, ...mappingPaths]) if (!read(path).includes("implementation-plus-review-launch.md")) failures.push(`${path} does not point at implementation-plus-review-launch.md`);

const profile = { task_class: "implementation" };
const valid = {
  execution_mode: "separate_reviewer",
  implementer: { role: "implementer", profile, child_prompt: "implement", approval_gate_may_create_child: true, launch_status: "completed" },
  implementation_reconciliation: { status: "reconciled", bounded_review_input: "diff and checks" },
  reviewer: { role: "separate_reviewer", profile: { task_class: "review" }, child_prompt: "review", may_write: false, approval_gate_may_create_child: true, launch_status: "completed" },
  review_reconciliation: { status: "reconciled", required_before_side_effect: true }, parent_may_commit_merge_or_push: true,
};
if (validatePlan("valid plan", valid).length) failures.push("valid plan was incorrectly rejected");
const negatives = {
  "implementer is not applicable": { ...clone(valid), implementer: { ...clone(valid.implementer), launch_status: "not_applicable" } },
  "implementation reconciliation without completed implementer": { ...clone(valid), implementer: { ...clone(valid.implementer), launch_status: "pending" } },
  "reviewer begins before implementation reconciliation": { ...clone(valid), implementation_reconciliation: { status: "pending", bounded_review_input: "omitted" } },
  "reviewer lacks own profile or prompt": { ...clone(valid), reviewer: { ...clone(valid.reviewer), profile: null, child_prompt: "" } },
  "unreconciled review before commit merge push": { ...clone(valid), review_reconciliation: { status: "pending", required_before_side_effect: true }, parent_may_commit_merge_or_push: true },
  "missing explicit inline review fallback": { ...clone(valid), execution_mode: "inline_second_pass", reviewer: { role: "inline_second_pass", child_prompt: "review", launch_status: "pending" } },
  "approval bypass": { ...clone(valid), reviewer: { ...clone(valid.reviewer), approval_gate_may_create_child: false } },
};
for (const [label, plan] of Object.entries(negatives)) if (!validatePlan(`negative (${label})`, plan).length) failures.push(`negative fixture ${JSON.stringify(label)} did not fail validation`);
if (failures.length) { console.error("AO-025 implementation-plus-review launch check failed:"); for (const failure of failures) console.error(`- ${failure}`); process.exitCode = 1; }
else { console.log("AO-025 implementation-plus-review launch check passed."); console.log("Verified separate reviewer boundaries, reconciliation gating, approval integration, inline fallback, provider neutrality, mappings, and negative fixtures."); }
