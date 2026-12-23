#!/usr/bin/env node

/**
 * AO-034 source-level smoke check for Codex session, subagent, fork, and
 * current-control mapping.
 *
 * This intentionally does not create, fork, or message a task. It checks that
 * the Codex-owned mapping covers official slash commands, hooks, app-server
 * session IDs, SDK and GUI task creation, subagents, fork identifiers, queued
 * handles, and AO-032 fallback without leaking concrete Codex controls into
 * shared core policy.
 */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const mappingPath =
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/runtime-mappings/codex-managed-task.md";
const launchMappingPath =
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/runtime-mappings/codex-task-launch.md";
const sharedCorePaths = [
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/SKILL.md",
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/policy.md",
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/reassessment.md",
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/project-context-handoff.md",
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/runtime-capability-probe.md",
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/control-reconciliation.md",
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/runtime-adapter-contract.md",
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/provider-mapping.md",
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/launch-contract.md",
];
const concreteRuntimeTokens = [
  "/model",
  "/reasoning",
  "/status",
  "clientThreadId",
  "threadId",
  "session_id",
  "sessionId",
  "fork_thread",
  "send_message_to_thread",
  "model_reasoning_effort",
  "SubagentStart",
  "SubagentStop",
  "gpt-5.",
  "thinking",
];

const readRepositoryFile = (relativePath) =>
  readFileSync(resolve(repositoryRoot, relativePath), "utf8");

const failures = [];
const requireMatch = (description, text, pattern) => {
  if (!pattern.test(text)) failures.push(description);
};

const mapping = readRepositoryFile(mappingPath);
const launchMapping = readRepositoryFile(launchMappingPath);

requireMatch(
  "the mapping does not state the AO-034 documentation refresh scope",
  mapping,
  /refreshed on 2026-12-23[\s\S]*?developer slash commands, hooks, subagents, app-server, and SDK thread creation[\s\S]*?No task, fork, message, or subagent was dispatched/,
);
requireMatch(
  "current-session observation and correction section is missing",
  mapping,
  /## Current-Session Observation And Correction[\s\S]*?`\/model`[\s\S]*?`\/reasoning`[\s\S]*?`\/status`/,
);
requireMatch(
  "hook model visibility and reasoning-effort absence are not documented",
  mapping,
  /Hooks[\s\S]*?Codex-specific `model`[\s\S]*?do not list a reasoning-effort field/,
);
requireMatch(
  "app-server session identity is not mapped",
  mapping,
  /`thread\.sessionId` identifies the live session tree root[\s\S]*?forked threads keep the root session id/,
);
requireMatch(
  "parent follow-up correction is not bounded as a parent control-plane action",
  mapping,
  /`send_message_to_thread`[\s\S]*?parent control-plane action for a follow-up request/,
);
requireMatch(
  "follow-up messaging does not require human authorization",
  mapping,
  /only when the human user explicitly authorizes messaging that task/,
);
requireMatch(
  "app-server thread model/effort fields are overclaimed or missing",
  mapping,
  /`model` and `reasoningEffort`[\s\S]*?not per-turn execution telemetry/,
);
requireMatch(
  "AO-032 pause/relaunch fallback is not defined",
  mapping,
  /If the requested profile requires stronger controls[\s\S]*?`relaunch`, `pause_for_review`, or `block`/,
);
requireMatch(
  "Codex subagent inheritance semantics are missing",
  mapping,
  /if a subagent model or `model_reasoning_effort` is not configured[\s\S]*?inherits the parent agent's model and reasoning effort/i,
);
requireMatch(
  "parent-created task ready and queued identifiers are not mapped",
  mapping,
  /ready task returns `threadId` and `hostId`[\s\S]*?`clientThreadId`, which is a queued handle/,
);
requireMatch(
  "forked task identifier behavior is not mapped",
  mapping,
  /`fork_thread`[\s\S]*?Same-directory forks return a child `threadId`[\s\S]*?worktree forks can return a `clientThreadId`/,
);
requireMatch(
  "app-server fork identifiers are not mapped",
  mapping,
  /`thread\/fork` creates a new thread id[\s\S]*?`forkedFromId`/,
);
requireMatch(
  "SDK thread creation and fork controls are not mapped",
  mapping,
  /TypeScript `startThread\(\{ model, modelReasoningEffort \}\)`[\s\S]*?Python `thread_start\(model=[\s\S]*?`run\(effort=/,
);
requireMatch(
  "subagent identifier visibility is overclaimed or missing",
  mapping,
  /Identifier visibility is `correlatable` only when the client exposes agent threads, subagent hook `agent_id`, or app-server subagent thread metadata; otherwise `unknown`/,
);
requireMatch(
  "normalized AO-034 probe facts are missing",
  mapping,
  /## Normalized Probe Facts For AO-034[\s\S]*?active_model:[\s\S]*?active_reasoning_effort:[\s\S]*?child_identifiers:/,
);
requireMatch(
  "Codex launch mapping does not preserve ready/queued identifier semantics",
  launchMapping,
  /ready child `threadId` or a queued `clientThreadId`/,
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
  console.error("AO-034 Codex session/subagent control check failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("AO-034 Codex session/subagent control check passed.");
  console.log(
    "Verified current-control observation, user/parent correction, hooks, app-server session IDs, SDK and GUI task creation, subagents, forks, queued handles, fallback, and shared-core boundaries.",
  );
}
