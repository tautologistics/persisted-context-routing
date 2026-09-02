#!/usr/bin/env node

/**
 * AO-020 offline checker for the versioned runtime mapping schema.
 *
 * This makes no network calls and dispatches no task. It extracts the
 * `# runtime-mapping-conformance` block from each runtime-owned mapping file,
 * validates every required field against `runtime-mapping-schema.md`, confirms
 * the shared schema reference stays provider-neutral, and runs negative
 * self-test fixtures proving that a missing abstract tier, a missing effort,
 * absent fallback rules, or absent refresh metadata each fail validation.
 */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const referenceDir = "plugins/adaptive-orchestration/skills/adaptive-orchestration/references";
const schemaPath = `${referenceDir}/runtime-mapping-schema.md`;
const mappingPaths = [
  `${referenceDir}/runtime-mappings/codex-task-launch.md`,
  `${referenceDir}/runtime-mappings/claude-code-task-launch.md`,
];
const SUPPORTED_SCHEMA_VERSIONS = [1];
const REQUIRED_MODEL_TIERS = ["small", "standard", "strong", "frontier"];
const REQUIRED_REASONING_EFFORTS = ["low", "medium", "high"];
const CONCRETE_RUNTIME_TOKENS = [
  "gpt-5.",
  "haiku",
  "sonnet",
  "opus",
  "--model",
  "--effort",
  "codex_app__",
  "create_thread",
  "thinking:",
  "xhigh",
  "ultracode",
];

const readRepositoryFile = (relativePath) => readFileSync(resolve(repositoryRoot, relativePath), "utf8");

/** Pull the fenced block whose first content line is the conformance marker. */
const extractConformanceBlock = (fileText) => {
  const match = fileText.match(/```[a-z]*\n(# runtime-mapping-conformance\n[\s\S]*?)\n```/);
  return match ? match[1] : null;
};

const parseListField = (block, field) => {
  const match = block.match(new RegExp(`^${field}:\\s*\\[([^\\]]*)\\]\\s*$`, "m"));
  if (!match) return null;
  return match[1]
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
};

const sameSet = (actual, expected) => {
  if (!Array.isArray(actual)) return false;
  const actualSet = new Set(actual);
  return actualSet.size === expected.length && expected.every((value) => actualSet.has(value));
};

/** Validate one conformance block. Returns an array of human-readable failures. */
const validateConformanceBlock = (label, block) => {
  const problems = [];
  if (block === null) {
    return [`${label}: no \`# runtime-mapping-conformance\` block found`];
  }

  const versionMatch = block.match(/^runtime_mapping_schema_version:\s*(\d+)\s*$/m);
  if (!versionMatch) {
    problems.push(`${label}: missing integer runtime_mapping_schema_version`);
  } else if (!SUPPORTED_SCHEMA_VERSIONS.includes(Number(versionMatch[1]))) {
    problems.push(`${label}: unsupported runtime_mapping_schema_version ${versionMatch[1]}`);
  }

  const hasRefreshMetadata = /^refresh_metadata:\s*$/m.test(block);
  const lastRefreshed = block.match(/^\s+last_refreshed:\s*(\d{4}-\d{2}-\d{2})\s*$/m);
  const hasSourcesKey = /^\s+sources:\s*$/m.test(block);
  const hasSourceEntry = /^\s+-\s+\S/m.test(block);
  const driftReview = block.match(/^\s+drift_review:\s*(\S.*)$/m);
  if (!hasRefreshMetadata || !lastRefreshed || !hasSourcesKey || !hasSourceEntry || !driftReview) {
    problems.push(`${label}: refresh_metadata must include last_refreshed (YYYY-MM-DD), at least one sources entry, and drift_review`);
  }

  const modelTiers = parseListField(block, "model_tier_coverage");
  if (!sameSet(modelTiers, REQUIRED_MODEL_TIERS)) {
    problems.push(`${label}: model_tier_coverage must be exactly [${REQUIRED_MODEL_TIERS.join(", ")}]`);
  }

  const reasoningEfforts = parseListField(block, "reasoning_effort_coverage");
  if (!sameSet(reasoningEfforts, REQUIRED_REASONING_EFFORTS)) {
    problems.push(`${label}: reasoning_effort_coverage must be exactly [${REQUIRED_REASONING_EFFORTS.join(", ")}]`);
  }

  const fallbackRules = block.match(/^fallback_rules:\s*(\S.*)$/m);
  if (!fallbackRules) {
    problems.push(`${label}: fallback_rules must be a non-empty pointer to the file's fallback prose`);
  }

  const overrides = block.match(/^host_account_overrides:\s*(supported|not_supported)\s*$/m);
  if (!overrides) {
    problems.push(`${label}: host_account_overrides must be \`supported\` or \`not_supported\``);
  }

  return problems;
};

const failures = [];

// 1. The shared schema reference must define the contract it claims to.
const schema = readRepositoryFile(schemaPath);
const requireInSchema = (description, pattern) => {
  if (!pattern.test(schema)) failures.push(`schema reference: ${description}`);
};
requireInSchema("no schema version declaration", /runtime_mapping_schema_version:\s*1/);
requireInSchema("no conformance block marker", /# runtime-mapping-conformance/);
requireInSchema("no abstract tier coverage rule", /model_tier_coverage: \[small, standard, strong, frontier\]/);
requireInSchema("no abstract effort coverage rule", /reasoning_effort_coverage: \[low, medium, high\]/);
requireInSchema("no fallback rules requirement", /## Fallback Rules Requirement/);
requireInSchema("no pre-launch validation requirement", /fail validation before launch/);
requireInSchema("no host/account override rules", /## Override Rules/);
requireInSchema("override rules change shared policy", /An override file must not:[\s\S]*?rename an abstract tier or effort/);

// 2. The real runtime mapping files must conform.
for (const mappingPath of mappingPaths) {
  const block = extractConformanceBlock(readRepositoryFile(mappingPath));
  failures.push(...validateConformanceBlock(mappingPath, block));
}

// 3. The shared schema reference must stay provider-neutral.
for (const token of CONCRETE_RUNTIME_TOKENS) {
  if (schema.includes(token)) {
    failures.push(`${schemaPath} leaks runtime-owned token ${JSON.stringify(token)}`);
  }
}

// 4. Negative self-test: each required-mapping defect must fail validation.
const validFixture = [
  "# runtime-mapping-conformance",
  "runtime_mapping_schema_version: 1",
  "refresh_metadata:",
  "  last_refreshed: 2026-08-30",
  "  sources:",
  "    - Example runtime documentation set",
  "  drift_review: Re-verify launch controls before a version-sensitive launch.",
  "model_tier_coverage: [small, standard, strong, frontier]",
  "reasoning_effort_coverage: [low, medium, high]",
  "fallback_rules: Defined in the fixture's fallback section.",
  "host_account_overrides: supported",
].join("\n");

const negativeFixtures = {
  "missing required abstract tier": validFixture.replace(
    "model_tier_coverage: [small, standard, strong, frontier]",
    "model_tier_coverage: [small, standard, frontier]",
  ),
  "missing required reasoning effort": validFixture.replace(
    "reasoning_effort_coverage: [low, medium, high]",
    "reasoning_effort_coverage: [low, high]",
  ),
  "absent fallback rules": validFixture.replace(/fallback_rules: .*\n/, ""),
  "absent refresh metadata": validFixture.replace(
    /refresh_metadata:\n(?:  .*\n|    .*\n)+/,
    "",
  ),
};

if (validateConformanceBlock("self-test valid fixture", validFixture).length > 0) {
  failures.push("self-test: the valid fixture was incorrectly rejected");
}
for (const [defect, fixture] of Object.entries(negativeFixtures)) {
  if (validateConformanceBlock(`self-test (${defect})`, fixture).length === 0) {
    failures.push(`self-test: "${defect}" did not fail validation`);
  }
}

if (failures.length > 0) {
  console.error("AO-020 runtime mapping schema check failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("AO-020 runtime mapping schema check passed.");
  console.log(
    `Verified schema contract, ${mappingPaths.length} conforming runtime mappings, provider neutrality, and negative fixtures for missing tier, missing effort, absent fallback rules, and absent refresh metadata.`,
  );
}
