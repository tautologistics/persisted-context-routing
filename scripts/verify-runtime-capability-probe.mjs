#!/usr/bin/env node

/** AO-019 source-level check for the shared runtime capability probe contract. */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const probePath = "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/runtime-capability-probe.md";
const sharedCorePaths = [
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/SKILL.md",
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/policy.md",
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/reassessment.md",
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/project-context-handoff.md",
  probePath,
];
const concreteRuntimeTokens = ["gpt-5.", "haiku", "sonnet", "opus", "--model", "--effort", "codex_app__", "create_thread", "thinking"];

const readRepositoryFile = (relativePath) => readFileSync(resolve(repositoryRoot, relativePath), "utf8");
const failures = [];
const requireMatch = (description, text, pattern) => {
  if (!pattern.test(text)) failures.push(description);
};

const probe = readRepositoryFile(probePath);
requireMatch("the probe does not cover all required control surfaces", probe, /launch_time_controls:[\s\S]*?current_session_observation:[\s\S]*?in_session_controls:[\s\S]*?subagent_controls:[\s\S]*?gui_manual_handoff:[\s\S]*?child_identifiers:/);
requireMatch("the probe omits a required normalized capability status", probe, /supported \| unavailable \| approval_required \| user_action_required \| unknown/);
requireMatch("the probe omits confirmation and effect timing", probe, /confirmation_required:[\s\S]*?effect_timing: current_turn \| next_request \| future_session \| launch_only \| unknown \| not_applicable/);
requireMatch("the probe omits evidence freshness", probe, /evidence_freshness: fresh \| stale \| missing \| unknown/);
requireMatch("the probe omits parent-visible child identifier semantics", probe, /parent_visibility: returned \| correlatable \| not_returned \| unknown/);
requireMatch("the probe does not make stale or unknown data fall back safely", probe, /For `stale`, `missing`, or `unknown` evidence,[\s\S]*?`recommendation_only`[\s\S]*?`pause_for_review` or `block`/);

for (const sharedCorePath of sharedCorePaths) {
  const contents = readRepositoryFile(sharedCorePath);
  for (const token of concreteRuntimeTokens) {
    if (contents.includes(token)) failures.push(`${sharedCorePath} leaks runtime-owned token ${JSON.stringify(token)}`);
  }
}

if (failures.length > 0) {
  console.error("AO-019 runtime capability probe check failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("AO-019 runtime capability probe check passed.");
  console.log("Verified portable control surfaces, statuses, timing, freshness, child identifiers, safe fallback, and core boundary.");
}
