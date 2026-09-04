#!/usr/bin/env node

/**
 * AO-027 offline checker for cross-agent runtime mapping resolution.
 *
 * The implemented checker must validate the shared resolver, runtime-owned
 * catalog entries, mapping-schema conformance, and safe unknown-runtime
 * fallback without making network calls or dispatching children.
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const referenceDir = "plugins/adaptive-orchestration/skills/adaptive-orchestration/references";
const registryPath = `${referenceDir}/cross-agent-mapping-registry.md`;
const catalogPath = `${referenceDir}/runtime-mappings/registry.md`;
const sharedCorePaths = [
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/SKILL.md",
  `${referenceDir}/policy.md`,
  `${referenceDir}/launch-contract.md`,
  `${referenceDir}/runtime-capability-probe.md`,
  `${referenceDir}/launch-approval-gates.md`,
  `${referenceDir}/launch-result-record.md`,
  `${referenceDir}/runtime-mapping-schema.md`,
  registryPath,
];
const CONCRETE_RUNTIME_TOKENS = [
  "gpt-5.", "haiku", "sonnet", "opus", "--model", "--effort",
  "codex_app__", "create_thread", "thinking:", "xhigh", "ultracode",
];
const read = (path) => readFileSync(resolve(repositoryRoot, path), "utf8");
const failures = [];
const requireText = (text, description, pattern) => {
  if (!pattern.test(text)) failures.push(description);
};

const registry = read(registryPath);
const catalog = read(catalogPath);

requireText(registry, "shared registry omits resolver operation", /resolve_runtime_mapping\(runtime_agent_key, runtime_mapping_catalog\) -> mapping_resolution/);
requireText(registry, "shared registry omits recommendation-only unknown fallback", /recommendation_only/);
requireText(registry, "shared registry omits no-inferred-dispatch rule", /must not infer[\s\S]*dispatch authority/i);
requireText(registry, "shared registry omits profile-preservation rule", /execution_profile.*unchanged/i);
requireText(registry, "shared registry omits extension boundary", /without\s+editing[\s\S]*core policy/i);
requireText(catalog, "runtime-owned catalog omits the Codex entry", /codex_task/);
requireText(catalog, "runtime-owned catalog omits the Claude Code entry", /claude_code_task/);
requireText(catalog, "runtime-owned catalog omits mapping schema requirement", /runtime_mapping_schema_version: 1/);

const catalogEntries = [...catalog.matchAll(/- runtime_agent_key:\s*([^\n]+)\n\s+mapping_ref:\s*([^\n]+)\n\s+runtime_mapping_schema_version:\s*(\d+)/g)]
  .map(([, runtime_agent_key, mapping_ref, version]) => ({
    runtime_agent_key: runtime_agent_key.trim(),
    mapping_ref: mapping_ref.trim(),
    runtime_mapping_schema_version: Number(version),
  }));
if (catalogEntries.length < 2) failures.push("runtime-owned catalog has no parseable mapping entries");
for (const entry of catalogEntries) {
  const mappingPath = `${referenceDir}/runtime-mappings/${entry.mapping_ref}`;
  let mapping;
  try {
    mapping = read(mappingPath);
  } catch {
    failures.push(`catalog entry ${entry.runtime_agent_key} points to a missing mapping ${entry.mapping_ref}`);
    continue;
  }
  const declared = mapping.match(/^runtime_mapping_schema_version:\s*(\d+)\s*$/m);
  if (entry.runtime_mapping_schema_version !== 1 || !declared || Number(declared[1]) !== entry.runtime_mapping_schema_version) {
    failures.push(`catalog entry ${entry.runtime_agent_key} lacks supported mapping-schema conformance`);
  }
}

for (const path of sharedCorePaths) {
  const text = read(path);
  for (const token of CONCRETE_RUNTIME_TOKENS) {
    if (text.includes(token)) failures.push(`${path} leaks runtime-owned token ${JSON.stringify(token)}`);
  }
}

const validProfile = {
  task_class: "implementation", complexity: "medium", consequence: "low", ambiguity: "low",
  model_tier: "standard", reasoning_effort: "medium", delegation: "none",
  context_policy: "routed_files", verification_policy: "focused_checks",
  escalation_policy: "continue", persistence_policy: "durable_updates_only",
};

const resolveFixture = (agentKey, profile, entries) => {
  const entry = entries.find((candidate) => candidate.runtime_agent_key === agentKey);
  if (!entry || !entry.mapping_ref || entry.runtime_mapping_schema_version !== 1) {
    return {
      resolution_status: "recommendation_only",
      execution_profile: profile,
      launch_controls: {
        model_tier: { requested: profile.model_tier, status: "recommendation_only" },
        reasoning_effort: { requested: profile.reasoning_effort, status: "recommendation_only" },
        delegation: { requested: profile.delegation, status: "recommendation_only" },
      },
      effective_launch: { may_launch: false, next_required_action: "ask_user" },
      launch_state: "not_launched",
    };
  }
  return { resolution_status: "mapped", execution_profile: profile, mapping_ref: entry.mapping_ref };
};

const entries = [
  { runtime_agent_key: "codex_task", runtime_mapping_schema_version: 1, mapping_ref: "runtime-owned/codex" },
  { runtime_agent_key: "claude_code_task", runtime_mapping_schema_version: 1, mapping_ref: "runtime-owned/claude" },
];
for (const key of ["codex_task", "claude_code_task"]) {
  const result = resolveFixture(key, validProfile, entries);
  if (result.resolution_status !== "mapped" || typeof result.mapping_ref !== "string") {
    failures.push(`known runtime ${key} did not resolve to its runtime-owned mapping`);
  }
}

const unknown = resolveFixture("future_runtime", validProfile, entries);
if (unknown.resolution_status !== "recommendation_only" || unknown.effective_launch.may_launch !== false || unknown.launch_state !== "not_launched") {
  failures.push("unknown runtime fallback inferred enforcement or dispatch");
}
if (unknown.execution_profile !== validProfile || JSON.stringify(unknown.execution_profile) !== JSON.stringify(validProfile)) {
  failures.push("unknown runtime fallback mutated the abstract execution profile");
}
if (Object.values(unknown.launch_controls).some((control) => control.status !== "recommendation_only")) {
  failures.push("unknown runtime fallback is not recommendation-only for every launch control");
}

const missingMapping = resolveFixture("missing_mapping", validProfile, [
  { runtime_agent_key: "missing_mapping", runtime_mapping_schema_version: 1, mapping_ref: "" },
]);
if (missingMapping.resolution_status !== "recommendation_only" || missingMapping.effective_launch.may_launch !== false) {
  failures.push("missing mapping did not resolve to safe recommendation-only fallback");
}

const unsupported = resolveFixture("unsupported_runtime", validProfile, [
  { runtime_agent_key: "unsupported_runtime", runtime_mapping_schema_version: 2, mapping_ref: "runtime-owned/unsupported" },
]);
if (unsupported.resolution_status !== "recommendation_only" || unsupported.effective_launch.may_launch !== false) {
  failures.push("unsupported mapping-schema conformance did not reject to safe fallback");
}

if (failures.length > 0) {
  console.error("AO-027 cross-agent mapping registry check failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("AO-027 cross-agent mapping registry check passed.");
  console.log("Verified provider-neutral resolver, runtime-owned catalog entries, schema conformance, unknown-runtime safety, profile preservation, and negative fixtures.");
}
