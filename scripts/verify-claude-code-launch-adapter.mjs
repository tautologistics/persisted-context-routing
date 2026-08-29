#!/usr/bin/env node

/**
 * AO-017 source-level smoke check for the Claude Code CLI launch adapter.
 *
 * This intentionally does not start a Claude Code session. It checks that a
 * runtime-owned adapter sends mapped model and effort values in one CLI
 * invocation while keeping the child prompt abstract.
 */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const adapterPath = "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/runtime-mappings/claude-code-task-launch.md";
const sharedCorePaths = [
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/SKILL.md",
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/policy.md",
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/reassessment.md",
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/project-context-handoff.md",
];
const concreteRuntimeTokens = [
  "haiku",
  "sonnet",
  "opus",
  "--model",
  "--effort",
  "claude ",
];

const readRepositoryFile = (relativePath) =>
  readFileSync(resolve(repositoryRoot, relativePath), "utf8");

const failures = [];
const requireMatch = (description, text, pattern) => {
  if (!pattern.test(text)) failures.push(description);
};

const adapter = readRepositoryFile(adapterPath);

requireMatch(
  "the adapter does not require mapped controls before CLI dispatch",
  adapter,
  /both controls have status `mapped`/,
);
requireMatch(
  "the CLI invocation does not send both model and effort with the child prompt",
  adapter,
  /claude\s+\\[\s\S]*?--model "\$mapped_model"[\s\S]*?--effort "\$mapped_effort"[\s\S]*?--print "\$child_task_prompt"/,
);
requireMatch(
  "the adapter does not state that concrete launch values stay out of the child prompt",
  adapter,
  /Keep concrete launch values out of that prompt\. They are command-line launch metadata, not child instructions\./,
);
requireMatch(
  "the launch result does not record only available session correlation values",
  adapter,
  /runtime-emitted identifier or optional session name when available/,
);
requireMatch(
  "the unavailable-control fallback is not recorded truthfully",
  adapter,
  /records that control as `unavailable` or `rejected`[\s\S]*?`recommendation_only`[\s\S]*?`not_launched`/,
);
requireMatch(
  "the adapter does not guard against unsupported model effort pairs",
  adapter,
  /selected model supports the requested effort/,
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
  console.error("AO-017 Claude Code CLI launch adapter smoke check failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("AO-017 Claude Code CLI launch adapter smoke check passed.");
  console.log("Verified mapped model/effort CLI controls, abstract child prompt, session correlation, fallback handling, and shared-core boundaries.");
}
