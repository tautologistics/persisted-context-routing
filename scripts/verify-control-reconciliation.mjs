#!/usr/bin/env node

/** AO-032 source-level check for the shared in-session control reconciliation contract. */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const reconciliationPath = "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/control-reconciliation.md";
const sharedCorePaths = [
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/SKILL.md",
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/policy.md",
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/reassessment.md",
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/project-context-handoff.md",
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/runtime-capability-probe.md",
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/runtime-adapter-contract.md",
  reconciliationPath,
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
  "thinking",
  "API_KEY",
];

const readRepositoryFile = (relativePath) => readFileSync(resolve(repositoryRoot, relativePath), "utf8");
const failures = [];
const requireMatch = (description, text, pattern) => {
  if (!pattern.test(text)) failures.push(description);
};

const reconciliation = readRepositoryFile(reconciliationPath);

requireMatch(
  "the reconciliation contract does not define the expected operation",
  reconciliation,
  /adaptive-orchestration\.reconcile_session_controls\(requested_profile, capability_probe_result, reconciliation_context\) -> control_reconciliation/,
);
requireMatch(
  "the result omits requested profile and observed current controls",
  reconciliation,
  /requested_profile:[\s\S]*?observed_current_controls:[\s\S]*?model_tier:[\s\S]*?reasoning_effort:/,
);
requireMatch(
  "the result omits observation freshness, switch attempt, confirmation, verification, effective controls, fallback, and next action",
  reconciliation,
  /observation_freshness:[\s\S]*?switch_attempt:[\s\S]*?confirmation:[\s\S]*?verification:[\s\S]*?effective_controls:[\s\S]*?fallback:[\s\S]*?next_action:/,
);
requireMatch(
  "the contract does not require observation or a user question before substantive work",
  reconciliation,
  /Before substantive file edits[\s\S]*?reconcile both `model_tier` and `reasoning_effort`[\s\S]*?ask the user/,
);
requireMatch(
  "the contract does not distinguish runtime enforcement from prompt guidance",
  reconciliation,
  /If a switch is only prompt guidance, set `enforcement: prompt_guidance_only`[\s\S]*?not runtime-enforced/,
);
requireMatch(
  "the contract does not require accepted switch verification",
  reconciliation,
  /An accepted switch is verified only when[\s\S]*?within the required timing boundary/,
);
requireMatch(
  "the fallback rules do not cover unknown weaker inadequate state",
  reconciliation,
  /Unknown weaker state is inadequate for consequence, ambiguity, or verification policy[\s\S]*?Relaunch under known adequate controls/,
);
requireMatch(
  "the fallback rules do not cover unavailable model or effort query",
  reconciliation,
  /Model tier cannot be queried[\s\S]*?Reasoning effort cannot be queried/,
);

for (const sharedCorePath of sharedCorePaths) {
  const contents = readRepositoryFile(sharedCorePath);
  for (const token of concreteRuntimeTokens) {
    if (contents.includes(token)) {
      failures.push(`${sharedCorePath} leaks runtime-owned token ${JSON.stringify(token)}`);
    }
  }
}

if (failures.length > 0) {
  console.error("AO-032 control reconciliation check failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("AO-032 control reconciliation check passed.");
  console.log("Verified result shape, startup guard, prompt-guidance boundary, switch verification, fallback behavior, and shared-core boundaries.");
}
