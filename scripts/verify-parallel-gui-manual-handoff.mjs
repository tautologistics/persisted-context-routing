#!/usr/bin/env node

/**
 * AO-035 source-level check for parallel GUI and manual handoff semantics.
 *
 * This intentionally does not launch child work. It verifies that the shared
 * AO-035 contract defines normalized dispatch, manual handoff, identifiers,
 * progress, cancellation, result collection, and launch states while concrete
 * runtime details remain confined to runtime-owned mappings.
 */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const handoffPath =
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/parallel-gui-manual-handoff.md";
const launchPath =
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/launch-contract.md";
const probePath =
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/runtime-capability-probe.md";
const codexLaunchPath =
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/runtime-mappings/codex-task-launch.md";
const codexManagedPath =
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/references/runtime-mappings/codex-managed-task.md";
const claudePath =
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
  handoffPath,
];
const concreteRuntimeTokens = [
  "gpt-5.",
  "haiku",
  "sonnet",
  "opus",
  "--model",
  "--effort",
  "claude agents",
  "codex_app__",
  "create_thread",
  "send_message_to_thread",
  "fork_thread",
  "thinking",
  "API_KEY",
  "CLAUDE_",
  "threadId",
  "clientThreadId",
];

const readRepositoryFile = (relativePath) =>
  readFileSync(resolve(repositoryRoot, relativePath), "utf8");

const failures = [];
const requireMatch = (description, text, pattern) => {
  if (!pattern.test(text)) failures.push(description);
};

const handoff = readRepositoryFile(handoffPath);
const launch = readRepositoryFile(launchPath);
const probe = readRepositoryFile(probePath);
const codexLaunch = readRepositoryFile(codexLaunchPath);
const codexManaged = readRepositoryFile(codexManagedPath);
const claude = readRepositoryFile(claudePath);

requireMatch(
  "the AO-035 contract does not define the conceptual operation",
  handoff,
  /adaptive-orchestration\.prepare_parallel_handoff\(launch_directives, runtime_surface_capabilities\) -> parallel_handoff_plan/,
);
requireMatch(
  "the surface comparison does not cover all required dimensions",
  handoff,
  /Programmatic dispatch \| Manual dispatch \| Parent-visible child identifier \| Progress observation \| Cancellation \| Result collection/,
);
requireMatch(
  "the surface comparison omits required child surface classes",
  handoff,
  /Parent-created GUI-visible task[\s\S]*?In-process subagent workflow[\s\S]*?Agent-view row[\s\S]*?Forked skill[\s\S]*?Desktop task chip/,
);
requireMatch(
  "the manual handoff prompt shape is missing required operator actions",
  handoff,
  /Manual launch required[\s\S]*?Before launch:[\s\S]*?model_tier[\s\S]*?reasoning_effort[\s\S]*?After launch:[\s\S]*?Report the child identifier/,
);
requireMatch(
  "the launch result omits normalized AO-035 states",
  handoff,
  /launch_state: created \| queued \| manually_required \| started_with_unknown_controls \| not_launched \| rejected/,
);
requireMatch(
  "the launch result omits progress, cancellation, or result collection",
  handoff,
  /progress_observation: supported \| manual \| unavailable \| unknown[\s\S]*?cancellation: supported \| manual \| unavailable \| unknown[\s\S]*?result_collection: supported \| manual \| unavailable \| unknown/,
);
requireMatch(
  "the contract does not preserve pre-dispatch control enforcement",
  handoff,
  /Apply model tier and reasoning effort through pre-dispatch controls[\s\S]*?Treat prompt-only model or effort instructions as `recommendation_only`, never as `mapped`/,
);
requireMatch(
  "the contract does not distinguish manually required from queued",
  handoff,
  /Do not collapse `manually_required` into `queued`/,
);
requireMatch(
  "the contract does not distinguish unknown controls from created",
  handoff,
  /Do not collapse `started_with_unknown_controls` into `created`/,
);
requireMatch(
  "launch-contract does not expose the AO-035 result state boundary",
  launch,
  /## Launch Result State Boundary[\s\S]*?`manually_required`[\s\S]*?`started_with_unknown_controls`/,
);
requireMatch(
  "runtime-capability-probe does not route GUI/manual facts to AO-035",
  probe,
  /parallel launch or manual handoff result[\s\S]*?`manually_required`[\s\S]*?`queued`[\s\S]*?started without verified control acceptance/,
);
requireMatch(
  "Codex launch mapping does not project AO-035 semantics",
  codexLaunch,
  /## AO-035 Parallel GUI And Manual Handoff Projection[\s\S]*?Codex app task creation[\s\S]*?Codex subagent workflow[\s\S]*?Codex forked task/,
);
requireMatch(
  "Codex managed mapping does not distinguish ready, queued, manual, and unknown-control states",
  codexManaged,
  /## AO-035 Parallel And Manual Child Semantics[\s\S]*?launch_state: created[\s\S]*?launch_state: queued[\s\S]*?manually_required[\s\S]*?started_with_unknown_controls/,
);
requireMatch(
  "Claude Code mapping does not project AO-035 semantics",
  claude,
  /## AO-035 Parallel GUI And Manual Handoff Projection[\s\S]*?Agent-view row[\s\S]*?Forked skill[\s\S]*?Background agent[\s\S]*?Desktop task chip/,
);
requireMatch(
  "Claude Code mapping does not use normalized AO-035 launch states",
  claude,
  /state: created \| queued \| manually_required \| started_with_unknown_controls \| not_launched \| rejected/,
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
  console.error("AO-035 parallel GUI/manual handoff check failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("AO-035 parallel GUI/manual handoff check passed.");
  console.log(
    "Verified normalized surface comparison, manual prompt shape, launch states, identifiers, progress, cancellation, result collection, runtime projections, and shared-core boundaries.",
  );
}
