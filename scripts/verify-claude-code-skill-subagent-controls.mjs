#!/usr/bin/env node

/**
 * AO-033 source-level smoke check for Claude Code skill and subagent controls.
 *
 * This intentionally does not start Claude Code. It checks that the
 * runtime-owned mapping covers skill frontmatter, forked skills, subagents,
 * Agent/Task tool fields, current-control observation, in-session correction,
 * and conservative task-chip handling without leaking concrete Claude Code
 * controls into shared core policy.
 */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const mappingPath =
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/runtime-mappings/claude-code-task-launch.md";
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
  "haiku",
  "sonnet",
  "opus",
  "fable",
  "--model",
  "--effort",
  "claude agents",
  "CLAUDE_CODE_SUBAGENT_MODEL",
  "CLAUDE_CODE_EFFORT_LEVEL",
  "CLAUDE_EFFORT",
  "PreModelSwitch",
  "PostModelSwitch",
  "Agent tool",
  "Task name",
];

const readRepositoryFile = (relativePath) =>
  readFileSync(resolve(repositoryRoot, relativePath), "utf8");

const failures = [];
const requireMatch = (description, text, pattern) => {
  if (!pattern.test(text)) failures.push(description);
};

const mapping = readRepositoryFile(mappingPath);

requireMatch(
  "the mapping does not state the AO-033 documentation refresh scope",
  mapping,
  /refreshed on 2026-12-23[\s\S]*?skills, subagents, hooks, status line, monitoring, permissions, Agent SDK tool schema/,
);
requireMatch(
  "the skill frontmatter section is missing",
  mapping,
  /## Skill, Forked-Skill, And Subagent Controls[\s\S]*?### Skill Frontmatter Controls/,
);
requireMatch(
  "skill model and effort are not mapped as turn-scoped controls",
  mapping,
  /Skill `model` and `effort` are turn-scoped controls/,
);
requireMatch(
  "forked skill context, agent, and background behavior is not covered",
  mapping,
  /`context: fork`[\s\S]*?`agent`[\s\S]*?`background`[\s\S]*?forked subagent/,
);
requireMatch(
  "subagent frontmatter model and effort support is not covered",
  mapping,
  /Subagent frontmatter `model`[\s\S]*?Subagent frontmatter `effort`/,
);
requireMatch(
  "the Agent/Task tool model mapping is missing",
  mapping,
  /The SDK-visible built-in tool schema names `Agent`; the previous `Task` name is still accepted as an alias[\s\S]*?`model`[\s\S]*?Per-invocation model override/,
);
requireMatch(
  "the Agent tool effort field is not mapped with its version bound",
  mapping,
  /Per-invocation effort[\s\S]*?2\.1\.292 or later[\s\S]*?documented Agent\/Task input schema includes an `effort` field/,
);
requireMatch(
  "background agent identifier behavior is not mapped",
  mapping,
  /`async_launched` output returns an `agentId`[\s\S]*?backgrounding-time `resolvedModel`/,
);
requireMatch(
  "current model and effort observation paths are incomplete",
  mapping,
  /Status line JSON[\s\S]*?`model\.id`, `model\.display_name`, `effort\.level`[\s\S]*?Monitoring or OpenTelemetry request events/,
);
requireMatch(
  "model-visible control observations are not bounded",
  mapping,
  /Do not assume the model itself can introspect the active model or effort/,
);
requireMatch(
  "Bash and hook environment boundaries are not documented",
  mapping,
  /`CLAUDE_SESSION_ID`, `CLAUDE_EFFORT`, `CLAUDE_SKILL_DIR`, and `CLAUDE_PROJECT_DIR`[\s\S]*?`CLAUDE_ENV_FILE`/,
);
requireMatch(
  "in-session /model and /effort correction timing is not documented",
  mapping,
  /`\/model <alias-or-name>`[\s\S]*?next request Claude Code makes in the current turn[\s\S]*?`\/effort <level>`[\s\S]*?applies to the next message sent/,
);
requireMatch(
  "rejected or denied model switches do not preserve the existing model",
  mapping,
  /preserve the existing model and record `switch_attempt\.model_tier\.status: rejected`/,
);
requireMatch(
  "task-chip model and effort behavior is not conservative",
  mapping,
  /Task-chip model selection \| `mapped` when[^|]*?otherwise `unavailable`[\s\S]*?Task-chip effort selection \| `unavailable` unless runtime-observed/,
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
  console.error("AO-033 Claude Code skill/subagent control check failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("AO-033 Claude Code skill/subagent control check passed.");
  console.log(
    "Verified skill frontmatter, forked skills, subagents, Agent/Task model-only invocation, observation, correction timing, conservative task chips, and shared-core boundaries.",
  );
}
