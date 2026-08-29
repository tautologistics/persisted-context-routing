#!/usr/bin/env node

/**
 * AO-016 source-level smoke check for the Codex parent launch adapter.
 *
 * This intentionally does not create a child task.  It checks the
 * runtime-owned adapter documentation that a parent must send mapped model and
 * thinking values in the same task-creation request, while keeping the child
 * prompt abstract.  The companion verification reference describes the
 * opt-in live-dispatch observation when a parent is authorized to create one.
 */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const adapterPath = "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/runtime-mappings/codex-task-launch.md";
const sharedCorePaths = [
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/SKILL.md",
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/policy.md",
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/reassessment.md",
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/project-context-handoff.md",
];
const concreteRuntimeTokens = [
  "gpt-5.",
  "codex_app__",
  "create_thread",
  "thinking",
  "--model",
  "--effort",
];

const readRepositoryFile = (relativePath) =>
  readFileSync(resolve(repositoryRoot, relativePath), "utf8");

const failures = [];
const requireMatch = (description, text, pattern) => {
  if (!pattern.test(text)) failures.push(description);
};

const adapter = readRepositoryFile(adapterPath);

requireMatch(
  "the adapter does not define mapped model and thinking values before task creation",
  adapter,
  /const mappedModel = directive\.launch_controls\.model_tier\.runtime_value;\s+const mappedThinking = directive\.launch_controls\.reasoning_effort\.runtime_value;/s,
);
requireMatch(
  "the task-creation request does not send both model and thinking metadata",
  adapter,
  /tools\.codex_app__create_thread\(\{[\s\S]*?model:\s*mappedModel,[\s\S]*?thinking:\s*mappedThinking,[\s\S]*?prompt:\s*directive\.child_task_prompt,[\s\S]*?\}\);/,
);
requireMatch(
  "the adapter does not state that concrete launch values stay out of the child prompt",
  adapter,
  /Keep concrete launch values out of that prompt\. They are task-creation metadata, not child instructions\./,
);
requireMatch(
  "the launch result does not accept either a ready child ID or a queued client ID",
  adapter,
  /ready child `threadId` or a queued `clientThreadId`/,
);
requireMatch(
  "the unavailable-control fallback is not recorded truthfully",
  adapter,
  /marks that control `unavailable`[\s\S]*?`recommendation_only`[\s\S]*?`not_launched`/,
);
requireMatch(
  "a rejected mapped launch pair does not record the control gap",
  adapter,
  /If the creation request rejects a mapped pair, record `rejected` and the same control gap/,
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
  console.error("AO-016 Codex launch adapter smoke check failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("AO-016 Codex launch adapter smoke check passed.");
  console.log("Verified mapped model/thinking metadata, abstract child prompt, result IDs, fallback handling, and shared-core boundaries.");
}
