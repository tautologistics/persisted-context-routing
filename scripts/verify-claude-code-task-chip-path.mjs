#!/usr/bin/env node

/**
 * AO-018 source-level smoke check for the Claude Code agent-view/task-chip path.
 *
 * This intentionally does not start Claude Code. It checks that the
 * runtime-owned mapping defines the documented agent-view dispatch-control path
 * and does not overclaim undocumented desktop task-chip model or effort fields.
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
  "claude agents",
];

const readRepositoryFile = (relativePath) =>
  readFileSync(resolve(repositoryRoot, relativePath), "utf8");

const failures = [];
const requireMatch = (description, text, pattern) => {
  if (!pattern.test(text)) failures.push(description);
};

const adapter = readRepositoryFile(adapterPath);

requireMatch(
  "the mapping does not state the current documentation refresh scope",
  adapter,
  /refreshed on 2026-12-23[\s\S]*?agent-view documentation[\s\S]*?desktop task-chip documentation/,
);
requireMatch(
  "the mapping does not distinguish undocumented desktop task-chip model or effort controls",
  adapter,
  /does not document a per-suggestion effort field/,
);
requireMatch(
  "the AO-018 section is missing",
  adapter,
  /## Parent-Side Agent View And Task-Chip Control Path/,
);
requireMatch(
  "the agent-view path does not require mapped defaults before dispatch",
  adapter,
  /Open agent view with the mapped dispatch defaults[\s\S]*?Verify the active defaults/,
);
requireMatch(
  "the agent-view invocation does not send both model and effort defaults",
  adapter,
  /claude agents\s+\\[\s\S]*?--model "\$mapped_model"[\s\S]*?--effort "\$mapped_effort"/,
);
requireMatch(
  "the child prompt is not kept abstract for UI dispatch",
  adapter,
  /Do not embed concrete model aliases or effort values in that prompt/,
);
requireMatch(
  "the agent-view effort dispatch-input command is not version-gated",
  adapter,
  /On 2\.1\.299 or later, `\/effort <level>` in the dispatch input/,
);
requireMatch(
  "the desktop task-chip path does not bound model selection to an available control",
  adapter,
  /Task-chip model selection \| `mapped` when `Options` or an observed model field is available, otherwise `unavailable`/,
);
requireMatch(
  "the desktop task-chip path does not mark effort selection unavailable by default",
  adapter,
  /Task-chip effort selection \| `unavailable` unless runtime-observed/,
);
requireMatch(
  "the UI result record is missing the AO-018 runtime target",
  adapter,
  /runtime_target: claude_code_agent_view_or_task_chip/,
);
requireMatch(
  "the UI fallback rule does not route to documented controls when task-chip controls are missing",
  adapter,
  /route through the agent-view or CLI path if the task risk requires enforced controls/,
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
  console.error("AO-018 Claude Code task-chip path smoke check failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("AO-018 Claude Code task-chip path smoke check passed.");
  console.log("Verified agent-view defaults, task-chip non-overclaiming, abstract child prompt, UI result record, and shared-core boundaries.");
}
