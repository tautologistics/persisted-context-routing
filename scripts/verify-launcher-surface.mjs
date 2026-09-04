#!/usr/bin/env node

/**
 * AO-030 offline launcher-surface checker.
 *
 * It validates the plugin-facing preparation flow only. It makes no network
 * calls, creates no child, queues no setup, and prepares no manual dispatch.
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const referenceDir = "plugins/adaptive-orchestration/skills/adaptive-orchestration/references";
const surfacePath = `${referenceDir}/launcher-surface.md`;
const skillPath = "plugins/adaptive-orchestration/skills/adaptive-orchestration/SKILL.md";
const readmePath = "README.md";
const sharedCorePaths = [
  skillPath,
  `${referenceDir}/launch-contract.md`,
  `${referenceDir}/launch-directive-fixtures.md`,
  `${referenceDir}/child-prompt-compiler.md`,
  `${referenceDir}/cross-agent-mapping-registry.md`,
  `${referenceDir}/mapping-drift-checks.md`,
  `${referenceDir}/launch-approval-gates.md`,
  `${referenceDir}/launch-result-record.md`,
  `${referenceDir}/end-to-end-launch-scenarios.md`,
  surfacePath,
];
const concreteRuntimeTokens = [
  "gpt-5.", "haiku", "sonnet", "opus", "--model", "--effort",
  "codex_app__", "create_thread", "thinking:", "xhigh", "ultracode",
];
const read = (path) => readFileSync(resolve(repositoryRoot, path), "utf8");
const failures = [];
const requireText = (text, description, pattern) => {
  if (!pattern.test(text)) failures.push(description);
};
const compact = (text) => text.replace(/\s+/g, " ").trim();
const runtimeLeak = (text) => concreteRuntimeTokens.find((token) => text.includes(token));

const surface = read(surfacePath);
const skill = read(skillPath);
const readme = read(readmePath);

requireText(surface, "launcher surface omits the plugin-invoked preparation entry point", /## Plugin-Invoked Preparation Entry Point[\s\S]*?adaptive-orchestration/);
for (const reference of [
  "launch-contract.md", "launch-directive-fixtures.md", "child-prompt-compiler.md",
  "cross-agent-mapping-registry.md", "mapping-drift-checks.md", "launch-approval-gates.md",
  "launch-result-record.md", "end-to-end-launch-scenarios.md",
]) requireText(surface, `launcher surface omits ${reference}`, new RegExp(reference.replace(".", "\\.")));
requireText(surface, "launcher surface omits the no-dispatch preparation boundary", /does not create a child, queue setup, or prepare a manual dispatch/i);
requireText(compact(surface), "launcher surface permits unsafe automatic dispatch", /Only an explicit, separately authorized parent dispatch action may create a child/i);
requireText(surface, "launcher surface omits Codex usage", /## Codex Usage/);
requireText(surface, "launcher surface omits Claude Code usage", /## Claude Code Usage/);
requireText(surface, "launcher surface omits Codex automatic/manual disclosure", /### Codex: automatic preparation and separate dispatch[\s\S]*?\*\*Automatic:\*\*[\s\S]*?\*\*Manual or approval-gated:\*\*/);
requireText(surface, "launcher surface omits Claude Code automatic/manual disclosure", /### Claude Code: automatic preparation and separate dispatch[\s\S]*?\*\*Automatic:\*\*[\s\S]*?\*\*Manual or approval-gated:\*\*/);
requireText(compact(surface), "launcher surface leaks concrete runtime controls into shared policy", /Concrete model names, effort values, flags, UI labels, identifiers, and dispatch mechanics stay in runtime-owned mappings/i);
requireText(surface, "launcher surface omits validation guidance", /## Installation And Validation[\s\S]*?plugin validate/);
requireText(skill, "adaptive-orchestration skill does not route launch preparation to the packaged surface", /launcher-surface\.md/);
requireText(readme, "README omits adaptive-orchestration invocation guidance", /adaptive-orchestration/);
requireText(readme, "README omits marketplace validation guidance", /plugin validate/);

for (const path of sharedCorePaths) {
  const text = read(path);
  const leakedToken = runtimeLeak(text);
  if (leakedToken) failures.push(`${path} leaks runtime-owned token ${JSON.stringify(leakedToken)}`);
}

const withoutEntryPoint = surface.replace("## Plugin-Invoked Preparation Entry Point", "## Preparation");
if (/## Plugin-Invoked Preparation Entry Point/.test(withoutEntryPoint)) failures.push("self-test: missing launch-preparation entry point was accepted");
const withoutManualDisclosure = surface.replace("### Codex: automatic preparation and separate dispatch", "### Codex runtime notes");
if (/### Codex: automatic preparation and separate dispatch[\s\S]*?\*\*Automatic:\*\*[\s\S]*?\*\*Manual or approval-gated:\*\*/.test(withoutManualDisclosure)) failures.push("self-test: omitted Codex manual disclosure was accepted");
const leakedCore = `${surface}\n--model`;
if (!runtimeLeak(leakedCore)) failures.push("self-test: concrete runtime leakage was not detected");
const unsafeSurface = compact(surface).replace("Only an explicit, separately authorized parent dispatch action may create a child", "Preparation may create a child");
if (/Only an explicit, separately authorized parent dispatch action may create a child/i.test(unsafeSurface)) failures.push("self-test: unsafe automatic dispatch wording was accepted");
const withoutValidation = surface.replace("## Installation And Validation", "## Installation");
if (/## Installation And Validation/.test(withoutValidation)) failures.push("self-test: missing validation guidance was accepted");

if (failures.length > 0) {
  console.error("AO-030 launcher-surface check failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("AO-030 launcher-surface check passed.");
  console.log("Verified the plugin entry point, runtime-specific user guidance, separate authorization boundary, provider-neutral shared policy, and marketplace validation guidance.");
}
