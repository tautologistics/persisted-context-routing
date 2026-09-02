#!/usr/bin/env node

/**
 * AO-021 offline checker for the provider-neutral child prompt compiler.
 *
 * This makes no network calls and dispatches no task. It confirms
 * `references/child-prompt-compiler.md` defines the compiler contract, confirms
 * the shared-core policy files stay provider-neutral, confirms both runtime
 * mappings point at the compiler, then compiles child prompts from
 * representative launch directives and runs negative self-test fixtures proving
 * that a missing required section, concrete model/effort metadata leaking into a
 * prompt while launch controls are mapped, and an absent fallback disclosure
 * while a launch control is unavailable each fail validation.
 */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const referenceDir = "plugins/adaptive-orchestration/skills/adaptive-orchestration/references";
const compilerPath = `${referenceDir}/child-prompt-compiler.md`;
const codexMappingPath = `${referenceDir}/runtime-mappings/codex-task-launch.md`;
const claudeMappingPath = `${referenceDir}/runtime-mappings/claude-code-task-launch.md`;
const sharedCorePaths = [
  "plugins/adaptive-orchestration/skills/adaptive-orchestration/SKILL.md",
  `${referenceDir}/policy.md`,
  `${referenceDir}/reassessment.md`,
  `${referenceDir}/project-context-handoff.md`,
  `${referenceDir}/runtime-capability-probe.md`,
  `${referenceDir}/control-reconciliation.md`,
  `${referenceDir}/runtime-adapter-contract.md`,
  `${referenceDir}/provider-mapping.md`,
  `${referenceDir}/launch-contract.md`,
  `${referenceDir}/launch-directive-fixtures.md`,
  `${referenceDir}/runtime-mapping-schema.md`,
  compilerPath,
];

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

const REQUIRED_SECTIONS = [
  "Objective",
  "Scope",
  "Routed context boundary",
  "Selected execution profile",
  "Verification",
  "Escalation",
  "Durable persistence",
  "Launch controls",
];

const PROFILE_FIELDS = [
  "task_class",
  "complexity",
  "consequence",
  "ambiguity",
  "model_tier",
  "reasoning_effort",
  "delegation",
  "context_policy",
  "verification_policy",
  "escalation_policy",
  "persistence_policy",
];

const CONTROL_KEYS = ["model_tier", "reasoning_effort", "delegation"];
const NOT_ENFORCED_MARKER = "not enforced through launch controls";
const APPROVAL_MARKER = "must not proceed past the gated action until";

const readRepositoryFile = (relativePath) => readFileSync(resolve(repositoryRoot, relativePath), "utf8");

/**
 * Reference implementation of the compiler defined in child-prompt-compiler.md.
 * It reads only abstract directive fields and never the runtime_value.
 */
const compileChildPrompt = (directive) => {
  const profile = directive.execution_profile;
  const controls = directive.launch_controls;

  const profileLines = PROFILE_FIELDS.map((field) => `  ${field}: ${profile[field]}`).join("\n");

  const notMapped = CONTROL_KEYS.filter((key) => controls[key].status !== "mapped");
  let disclosure;
  if (notMapped.length === 0) {
    disclosure =
      "All requested launch controls (model tier, reasoning effort, delegation) were applied as " +
      "pre-dispatch task-creation metadata; the abstract execution profile above is the intended " +
      "posture. Report any runtime launch-control gap you can observe.";
  } else {
    disclosure = notMapped
      .map((key) => {
        const control = controls[key];
        if (control.status === "approval_required") {
          return (
            `- ${key} (requested ${control.requested}) is approval_required at launch; you ` +
            `${APPROVAL_MARKER} the required approval is recorded. Prompt text is not approval.`
          );
        }
        return (
          `- ${key} (requested ${control.requested}) was ${control.status} at launch and was ` +
          `${NOT_ENFORCED_MARKER}. Treat the abstract execution profile above as the intended ` +
          "posture, check active controls through control-reconciliation.md when the runtime " +
          "exposes current-session observation, report the launch-control gap, and stop rather " +
          "than silently proceed when this un-enforced posture is inadequate for the task's " +
          "consequence, ambiguity, or verification policy."
        );
      })
      .join("\n");
  }

  return [
    `Objective: ${directive.child_task_prompt.objective}`,
    `Scope: ${directive.child_task_prompt.scope}`,
    `Routed context boundary: ${directive.child_task_prompt.routed_context_boundary}`,
    `Selected execution profile:\n${profileLines}`,
    `Verification: ${directive.child_task_prompt.verification}`,
    `Escalation: ${directive.child_task_prompt.escalation}`,
    "Durable persistence: return only synthesized decisions, findings, issues, actions, " +
      "current-state changes, or questions; do not persist raw transcripts.",
    `Launch controls:\n${disclosure}`,
  ].join("\n");
};

/**
 * Validate a compiled prompt against the compiler contract. Returns an array of
 * human-readable failures.
 */
const validateCompiledPrompt = (label, prompt, directive) => {
  const problems = [];

  for (const section of REQUIRED_SECTIONS) {
    if (!new RegExp(`(^|\\n)${section}:`, "m").test(prompt)) {
      problems.push(`${label}: missing required section "${section}"`);
    }
  }

  for (const field of PROFILE_FIELDS) {
    if (!new RegExp(`\\n\\s+${field}:\\s*\\S`, "m").test(prompt)) {
      problems.push(`${label}: Selected execution profile omits abstract field "${field}"`);
    }
  }

  for (const token of CONCRETE_RUNTIME_TOKENS) {
    if (prompt.includes(token)) {
      problems.push(`${label}: prompt leaks concrete runtime token ${JSON.stringify(token)}`);
    }
  }

  // Directive-aware leak check: a mapped control's concrete runtime_value must
  // never be duplicated into the prompt text.
  for (const key of CONTROL_KEYS) {
    const runtimeValue = directive.launch_controls[key].runtime_value;
    if (runtimeValue && prompt.includes(runtimeValue)) {
      problems.push(
        `${label}: prompt duplicates concrete ${key} launch metadata ${JSON.stringify(runtimeValue)}`,
      );
    }
  }

  // Mandatory fallback disclosure whenever a control is not mapped.
  for (const key of CONTROL_KEYS) {
    const status = directive.launch_controls[key].status;
    if (status === "recommendation_only" || status === "unavailable") {
      if (!prompt.includes(NOT_ENFORCED_MARKER)) {
        problems.push(
          `${label}: ${key} is ${status} but the prompt has no "${NOT_ENFORCED_MARKER}" fallback disclosure`,
        );
      }
    }
    if (status === "approval_required" && !prompt.includes(APPROVAL_MARKER)) {
      problems.push(`${label}: ${key} is approval_required but the prompt states no approval gate`);
    }
  }

  return problems;
};

const failures = [];
const requireInCompiler = (description, pattern) => {
  if (!pattern.test(compiler)) failures.push(`compiler reference: ${description}`);
};

const compiler = readRepositoryFile(compilerPath);

// 1. The shared compiler reference must define the contract it claims to.
requireInCompiler(
  "no conceptual operation",
  /adaptive-orchestration\.compile_child_prompt\(launch_directive\) -> child_task_prompt/,
);
requireInCompiler(
  "no ordered required section list",
  /Objective:[\s\S]*?Scope:[\s\S]*?Routed context boundary:[\s\S]*?Selected execution profile:[\s\S]*?Verification:[\s\S]*?Escalation:[\s\S]*?Durable persistence:[\s\S]*?Launch controls:/,
);
requireInCompiler("no abstract-only rule", /Use only abstract values\./);
requireInCompiler(
  "no no-duplicate-metadata rule for mapped controls",
  /Do not duplicate concrete model or reasoning metadata that rides through launch\s+controls\./,
);
requireInCompiler(
  "no mandatory fallback disclosure for non-mapped controls",
  /fallback disclosure is mandatory whenever a control is not `mapped`/,
);
requireInCompiler(
  "no approval_required handling",
  /must not proceed past the gated action until the required\s+approval is recorded/,
);
requireInCompiler(
  "no Codex/Claude Code portability statement",
  /The compiled prompt is provider-neutral and is the same for every runtime\./,
);
requireInCompiler("no offline validation description", /scripts\/verify-child-prompt-compiler\.mjs/);

// 2. Shared-core policy files, including this reference, must stay provider-neutral.
for (const sharedCorePath of sharedCorePaths) {
  const contents = readRepositoryFile(sharedCorePath);
  for (const token of CONCRETE_RUNTIME_TOKENS) {
    if (contents.includes(token)) {
      failures.push(`${sharedCorePath} leaks runtime-owned token ${JSON.stringify(token)}`);
    }
  }
}

// 3. Both runtime mappings must point at the shared compiler.
for (const mappingPath of [codexMappingPath, claudeMappingPath]) {
  const mapping = readRepositoryFile(mappingPath);
  if (!mapping.includes("child-prompt-compiler.md")) {
    failures.push(`${mappingPath} does not point at child-prompt-compiler.md`);
  }
}

// 4. Compile representative directives and self-test the failure modes.
const mappedDirective = {
  execution_profile: {
    task_class: "implementation",
    complexity: "medium",
    consequence: "medium",
    ambiguity: "low",
    model_tier: "standard",
    reasoning_effort: "medium",
    delegation: "none",
    context_policy: "routed_files",
    verification_policy: "focused_checks",
    escalation_policy: "continue",
    persistence_policy: "durable_updates_only",
  },
  launch_controls: {
    model_tier: { requested: "standard", status: "mapped", runtime_value: "runtime-standard-alias" },
    reasoning_effort: { requested: "medium", status: "mapped", runtime_value: "runtime-medium-effort" },
    delegation: { requested: "none", status: "mapped" },
  },
  child_task_prompt: {
    objective: "Implement the scoped change and its focused verification.",
    scope: "Named files only; do not broaden the public contract.",
    routed_context_boundary: "Selected task and decision references; unrelated history omitted.",
    verification: "Run the focused checks named by the task and inspect the diff.",
    escalation: "Report a missing launch control; pause for changed scope or a new high-consequence finding.",
  },
};

const unavailableDirective = {
  execution_profile: { ...mappedDirective.execution_profile, model_tier: "strong", reasoning_effort: "high" },
  launch_controls: {
    model_tier: { requested: "strong", status: "unavailable" },
    reasoning_effort: { requested: "high", status: "recommendation_only" },
    delegation: { requested: "none", status: "mapped" },
  },
  child_task_prompt: { ...mappedDirective.child_task_prompt },
};

const mappedPrompt = compileChildPrompt(mappedDirective);
const unavailablePrompt = compileChildPrompt(unavailableDirective);

if (validateCompiledPrompt("self-test mapped directive", mappedPrompt, mappedDirective).length > 0) {
  failures.push("self-test: the all-mapped compiled prompt was incorrectly rejected");
}
if (
  validateCompiledPrompt("self-test unavailable directive", unavailablePrompt, unavailableDirective).length > 0
) {
  failures.push("self-test: the fallback-disclosing compiled prompt was incorrectly rejected");
}

const negativeFixtures = {
  "missing required section": {
    prompt: mappedPrompt.replace(/\nVerification: .*/, ""),
    directive: mappedDirective,
  },
  "concrete model metadata leaks while launch controls are mapped": {
    prompt: `${mappedPrompt}\nNote: child was launched on ${mappedDirective.launch_controls.model_tier.runtime_value}.`,
    directive: mappedDirective,
  },
  "absent fallback disclosure while a launch control is unavailable": {
    prompt: mappedPrompt.replace(
      /Launch controls:\n[\s\S]*$/,
      "Launch controls:\nAll requested launch controls were applied as pre-dispatch metadata.",
    ),
    directive: unavailableDirective,
  },
};

for (const [defect, { prompt, directive }] of Object.entries(negativeFixtures)) {
  if (validateCompiledPrompt(`self-test (${defect})`, prompt, directive).length === 0) {
    failures.push(`self-test: "${defect}" did not fail validation`);
  }
}

if (failures.length > 0) {
  console.error("AO-021 child prompt compiler check failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("AO-021 child prompt compiler check passed.");
  console.log(
    "Verified compiler contract, provider neutrality across shared-core files, runtime-mapping pointers, and negative fixtures for a missing section, mapped-control metadata leakage, and absent fallback disclosure.",
  );
}
