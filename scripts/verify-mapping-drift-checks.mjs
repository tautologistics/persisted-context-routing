#!/usr/bin/env node

/**
 * AO-028 offline checker for runtime-mapping freshness.
 *
 * It makes no network calls and creates no child task. It keeps mapping-schema
 * conformance separate from freshness: only a selected mapping is evaluated
 * here, and high-risk launch fixtures may not treat stale or unknown freshness
 * as mapped enforcement.
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const referenceDir = "plugins/adaptive-orchestration/skills/adaptive-orchestration/references";
const driftPath = `${referenceDir}/mapping-drift-checks.md`;
const launchContractPath = `${referenceDir}/launch-contract.md`;
const registryPath = `${referenceDir}/cross-agent-mapping-registry.md`;
const mappingPaths = [
  `${referenceDir}/runtime-mappings/codex-task-launch.md`,
  `${referenceDir}/runtime-mappings/claude-code-task-launch.md`,
];
const sharedCorePaths = [
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/SKILL.md",
  `${referenceDir}/policy.md`,
  `${referenceDir}/runtime-capability-probe.md`,
  `${referenceDir}/launch-approval-gates.md`,
  launchContractPath,
  registryPath,
  driftPath,
];
const CONCRETE_RUNTIME_TOKENS = [
  "gpt-5.", "haiku", "sonnet", "opus", "--model", "--effort",
  "codex_app__", "create_thread", "thinking:", "xhigh", "ultracode",
];
const MAX_MAPPING_AGE_DAYS = 30;
const read = (path) => readFileSync(resolve(repositoryRoot, path), "utf8");
const failures = [];
const requireText = (text, description, pattern) => {
  if (!pattern.test(text)) failures.push(description);
};

const extractConformanceBlock = (text) => {
  const match = text.match(/```[a-z]*\n(# runtime-mapping-conformance\n[\s\S]*?)\n```/);
  return match ? match[1] : null;
};

const mappingFreshness = (block, now = new Date()) => {
  if (!block) return { status: "unknown" };
  const dateValue = block.match(/^\s+last_refreshed:\s*(\S.*?)\s*$/m)?.[1];
  const sources = [...block.matchAll(/^\s+-\s+(\S.*)$/gm)].map((match) => match[1].trim());
  if (!dateValue || sources.length === 0) return { status: "missing" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) return { status: "unknown" };
  const refreshedAt = new Date(`${dateValue}T00:00:00Z`);
  if (Number.isNaN(refreshedAt.valueOf())) return { status: "unknown" };
  const ageDays = Math.floor((now - refreshedAt) / 86_400_000);
  if (ageDays < 0) return { status: "unknown" };
  return { status: ageDays > MAX_MAPPING_AGE_DAYS ? "stale" : "fresh", ageDays, sources };
};

const highRiskFallback = (freshness, profile) => {
  const highRisk = profile.consequence === "high" || profile.ambiguity === "high" || profile.model_tier === "frontier";
  if (freshness.status === "fresh") return { modelStatus: "mapped", mayLaunch: true, nextAction: "none" };
  if (highRisk) return { modelStatus: "unavailable", mayLaunch: false, nextAction: "pause_for_review" };
  return { modelStatus: "recommendation_only", mayLaunch: false, nextAction: "ask_user" };
};

const drift = read(driftPath);
const launchContract = read(launchContractPath);
const registry = read(registryPath);
requireText(drift, "shared drift reference omits selected-mapping freshness operation", /evaluate_mapping_freshness\(runtime_mapping, launch_context\) -> mapping_freshness_result/);
requireText(drift, "shared drift reference omits fresh/stale/missing/unknown statuses", /fresh \| stale \| missing \| unknown/);
requireText(drift, "shared drift reference omits source-reference requirement", /source references/i);
requireText(drift, "shared drift reference omits high-risk pause or block fallback", /high-risk[\s\S]*?pause_for_review or block/i);
requireText(drift, "shared drift reference does not keep schema validation separate", /does not change[\s\S]*?mapping-schema/i);
requireText(launchContract, "launch contract does not require mapping freshness before adaptation", /mapping-drift-checks\.md/);
requireText(registry, "registry does not require selected-mapping freshness", /mapping-drift-checks\.md/);

for (const path of sharedCorePaths) {
  const text = read(path);
  for (const token of CONCRETE_RUNTIME_TOKENS) {
    if (text.includes(token)) failures.push(`${path} leaks runtime-owned token ${JSON.stringify(token)}`);
  }
}

for (const path of mappingPaths) {
  const mapping = read(path);
  const block = extractConformanceBlock(mapping);
  const freshness = mappingFreshness(block);
  if (freshness.status !== "fresh") failures.push(`${path} has ${freshness.status} refresh metadata`);
  requireText(mapping, `${path} omits runtime-owned refresh procedure`, /## Mapping Refresh Procedure/);
  requireText(mapping, `${path} does not point to mapping drift checks`, /mapping-drift-checks\.md/);
}

const validBlock = [
  "# runtime-mapping-conformance",
  "runtime_mapping_schema_version: 1",
  "refresh_metadata:",
  "  last_refreshed: 2026-08-30",
  "  sources:",
  "    - Runtime documentation set",
  "  drift_review: Re-verify runtime-owned controls before launch.",
].join("\n");
const fixtureNow = new Date("2026-09-03T00:00:00Z");
if (mappingFreshness(validBlock, fixtureNow).status !== "fresh") failures.push("self-test: fresh metadata was not accepted");
if (mappingFreshness(validBlock.replace(/last_refreshed: 2026-08-30/, "last_refreshed: 2026-07-01"), fixtureNow).status !== "stale") failures.push("self-test: stale metadata was not flagged");
if (mappingFreshness(validBlock.replace(/    - Runtime documentation set\n/, ""), fixtureNow).status !== "missing") failures.push("self-test: missing source references were not flagged");
if (mappingFreshness(validBlock.replace(/last_refreshed: 2026-08-30/, "last_refreshed: not-a-date"), fixtureNow).status !== "unknown") failures.push("self-test: unsupported freshness was not treated as unknown");

const highRisk = { consequence: "high", model_tier: "frontier" };
for (const status of ["stale", "missing", "unknown"]) {
  const fallback = highRiskFallback({ status }, highRisk);
  if (fallback.modelStatus === "mapped" || fallback.mayLaunch || !["pause_for_review", "block"].includes(fallback.nextAction)) {
    failures.push(`self-test: high-risk ${status} freshness inferred unsafe mapped launch`);
  }
}
const ambiguousRisk = highRiskFallback({ status: "unknown" }, { consequence: "low", ambiguity: "high", model_tier: "standard" });
if (ambiguousRisk.mayLaunch || ambiguousRisk.modelStatus === "mapped") {
  failures.push("self-test: high-ambiguity unknown freshness inferred unsafe mapped launch");
}

if (failures.length > 0) {
  console.error("AO-028 mapping drift check failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("AO-028 mapping drift check passed.");
  console.log("Verified selected-mapping freshness, source references, provider-neutral shared contracts, runtime-owned refresh procedures, and safe high-risk fallback fixtures.");
}
