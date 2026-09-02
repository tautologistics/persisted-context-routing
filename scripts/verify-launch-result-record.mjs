#!/usr/bin/env node

/**
 * AO-022 offline checker for the durable launch result and audit record.
 *
 * This makes no network calls and dispatches no task. It confirms
 * `references/launch-result-record.md` defines the record contract, confirms the
 * shared-core policy files stay provider-neutral, confirms both runtime launch
 * mappings point at the shared record, then validates representative
 * `launch_result_record` values and runs negative self-test fixtures proving that
 * a missing required field, an unflagged requested-vs-launched model/effort
 * mismatch, and raw transcript/telemetry content included instead of a
 * synthesized durable update each fail validation.
 */
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const referenceDir = "plugins/adaptive-orchestration/skills/adaptive-orchestration/references";
const recordPath = `${referenceDir}/launch-result-record.md`;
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
  `${referenceDir}/child-prompt-compiler.md`,
  `${referenceDir}/parallel-gui-manual-handoff.md`,
  recordPath,
];

// Shared with the sibling verify scripts (verify-child-prompt-compiler.mjs,
// verify-runtime-mapping-schema.mjs).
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

const MODEL_TIERS = ["small", "standard", "strong", "frontier"];
const REASONING_EFFORTS = ["low", "medium", "high"];
const CONTROL_STATUSES = [
  "mapped",
  "recommendation_only",
  "approval_required",
  "unavailable",
  "rejected",
];
const FALLBACK_STATUSES = [
  "none",
  "recommendation_only",
  "unavailable",
  "approval_required",
  "rejected",
];
const LAUNCH_STATES = [
  "created",
  "queued",
  "manually_required",
  "started_with_unknown_controls",
  "not_launched",
  "rejected",
];
const NEXT_REQUIRED_ACTIONS = [
  "none",
  "ask_user",
  "request_approval",
  "pause_for_review",
  "block",
];
const DURABLE_UPDATE_TYPES = [
  "finding",
  "decision",
  "issue",
  "action",
  "non_goal",
  "current_state",
  "question",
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
// Keys that carry raw, un-synthesized content and must never appear in a record.
const FORBIDDEN_RAW_KEYS = [
  "transcript",
  "raw_transcript",
  "child_transcript",
  "message_log",
  "messages",
  "provider_telemetry",
  "telemetry",
  "telemetry_dump",
  "raw_events",
  "token_usage",
  "usage_events",
];

const readRepositoryFile = (relativePath) => readFileSync(resolve(repositoryRoot, relativePath), "utf8");

const isNonEmptyString = (value) => typeof value === "string" && value.trim().length > 0;

const collectKeys = (node, out) => {
  if (Array.isArray(node)) {
    for (const entry of node) collectKeys(entry, out);
  } else if (node && typeof node === "object") {
    for (const [key, value] of Object.entries(node)) {
      out.add(key);
      collectKeys(value, out);
    }
  }
  return out;
};

/**
 * Validate a launch_result_record against launch-result-record.md.
 * Returns an array of human-readable failures.
 */
const validateLaunchResultRecord = (label, record) => {
  const problems = [];
  const fail = (message) => problems.push(`${label}: ${message}`);

  if (!record || typeof record !== "object") {
    return [`${label}: record is not an object`];
  }

  // Required top-level fields.
  const profile = record.requested_profile;
  if (!profile || typeof profile !== "object") {
    fail("missing required field requested_profile");
  } else {
    for (const field of PROFILE_FIELDS) {
      if (!isNonEmptyString(String(profile[field] ?? ""))) {
        fail(`requested_profile omits abstract field "${field}"`);
      }
    }
    if (profile.model_tier && !MODEL_TIERS.includes(profile.model_tier)) {
      fail(`requested_profile.model_tier "${profile.model_tier}" is not abstract`);
    }
    if (profile.reasoning_effort && !REASONING_EFFORTS.includes(profile.reasoning_effort)) {
      fail(`requested_profile.reasoning_effort "${profile.reasoning_effort}" is not abstract`);
    }
  }

  const controls = record.mapped_controls;
  if (!controls || typeof controls !== "object") {
    fail("missing required field mapped_controls");
  } else {
    for (const key of ["model_tier", "reasoning_effort"]) {
      const control = controls[key];
      if (!control || typeof control !== "object") {
        fail(`mapped_controls.${key} is missing`);
        continue;
      }
      if (!CONTROL_STATUSES.includes(control.status)) {
        fail(`mapped_controls.${key}.status "${control.status}" is not in the shared vocabulary`);
      }
      const requestedDomain = key === "model_tier" ? MODEL_TIERS : REASONING_EFFORTS;
      if (!requestedDomain.includes(control.requested)) {
        fail(`mapped_controls.${key}.requested "${control.requested}" is not abstract`);
      }
    }
  }

  if (!FALLBACK_STATUSES.includes(record.fallback_status)) {
    fail(`missing or invalid required field fallback_status ("${record.fallback_status}")`);
  }

  if (!LAUNCH_STATES.includes(record.launch_state)) {
    fail(`missing or invalid required field launch_state ("${record.launch_state}")`);
  }

  if (!record.child_identifier || typeof record.child_identifier !== "object") {
    fail("missing required field child_identifier");
  } else {
    const { value_ref: valueRef, kind } = record.child_identifier;
    const noChildKinds = ["none", "pending_user_action"];
    if (!isNonEmptyString(valueRef) && !noChildKinds.includes(kind)) {
      fail("child_identifier has no value_ref and kind does not explain the absence");
    }
  }

  if (!NEXT_REQUIRED_ACTIONS.includes(record.next_required_action)) {
    fail(`missing or invalid required field next_required_action ("${record.next_required_action}")`);
  }

  if (!isNonEmptyString(record.rationale)) {
    fail("missing required field rationale");
  }

  // Abstraction: no concrete runtime token anywhere in the serialized record.
  const serialized = JSON.stringify(record);
  for (const token of CONCRETE_RUNTIME_TOKENS) {
    if (serialized.includes(token)) {
      fail(`record leaks concrete runtime token ${JSON.stringify(token)}`);
    }
  }

  // Mismatch flagging: a differing abstract read-back must be flagged.
  const mismatch = record.control_mismatch ?? {};
  const flaggedFields = new Set(Array.isArray(mismatch.fields) ? mismatch.fields : []);
  for (const [key, launchedKey] of [
    ["model_tier", "launched_tier"],
    ["reasoning_effort", "launched_effort"],
  ]) {
    const control = controls?.[key];
    if (!control || typeof control !== "object") continue;
    const launched = control[launchedKey];
    const known = launched !== undefined && launched !== "unknown";
    if (known && launched !== control.requested) {
      if (mismatch.detected !== true) {
        fail(`${key} launched as "${launched}" but control_mismatch.detected is not true`);
      }
      if (!flaggedFields.has(key)) {
        fail(`${key} launched as "${launched}" but is not listed in control_mismatch.fields`);
      }
      if (control.match !== "mismatch") {
        fail(`${key} launched as "${launched}" but its match is "${control.match}" not "mismatch"`);
      }
    }
  }

  // Persistence boundary: no raw transcript / telemetry keys; durable refs typed.
  // The `excluded` block legitimately names these keys as declarations, so scan
  // every part of the record except that block.
  const { excluded: _excludedDeclaration, ...scannableRecord } = record;
  const keys = collectKeys(scannableRecord, new Set());
  for (const forbidden of FORBIDDEN_RAW_KEYS) {
    if (keys.has(forbidden)) {
      fail(`record embeds raw key "${forbidden}" instead of a synthesized durable update`);
    }
  }
  if (record.durable_context_refs !== undefined) {
    if (!Array.isArray(record.durable_context_refs)) {
      fail("durable_context_refs must be an array when present");
    } else {
      for (const [index, entry] of record.durable_context_refs.entries()) {
        if (!entry || !DURABLE_UPDATE_TYPES.includes(entry.update_type)) {
          fail(`durable_context_refs[${index}].update_type is not a supported project-context type`);
        }
        if (!isNonEmptyString(entry?.summary)) {
          fail(`durable_context_refs[${index}].summary is empty`);
        }
      }
    }
  }
  if (record.excluded?.raw_transcripts !== "excluded") {
    fail("excluded.raw_transcripts must be \"excluded\"");
  }

  return problems;
};

const failures = [];

// 1. The shared reference must define the contract it claims to.
const recordDoc = readRepositoryFile(recordPath);
const requireInDoc = (description, pattern) => {
  if (!pattern.test(recordDoc)) failures.push(`launch-result-record reference: ${description}`);
};
requireInDoc(
  "no conceptual operation",
  /adaptive-orchestration\.record_launch_result\(launch_directive, runtime_launch_result\) -> launch_result_record/,
);
requireInDoc("no record shape block", /launch_result_record:\s*\n\s+schema: launch_result_record\/v1/);
requireInDoc("no required fields section", /## Required Fields/);
requireInDoc(
  "no reuse of normalized launch states",
  /created \\?\| queued \\?\| manually_required \\?\| started_with_unknown_controls \\?\| not_launched \\?\| rejected/,
);
requireInDoc(
  "no reuse of the next_required_action vocabulary",
  /none \\?\| ask_user \\?\| request_approval \\?\| pause_for_review \\?\| block/,
);
requireInDoc(
  "no abstract control status vocabulary",
  /mapped \\?\| recommendation_only \\?\| approval_required \\?\| unavailable \\?\| rejected/,
);
requireInDoc("no abstract model tier domain", /small \\?\| standard \\?\| strong \\?\| frontier/);
requireInDoc("no abstract reasoning effort domain", /low \\?\| medium \\?\| high/);
requireInDoc("no opaque runtime-owned field rule", /opaque runtime-owned field|opaque pointer to the runtime-owned/);
requireInDoc("no mismatch flagging rule", /## Mismatch Flagging[\s\S]*?Requested-vs-launched\s+mismatches are always flagged\./);
requireInDoc(
  "no running-child-cannot-repair statement",
  /running child cannot (?:honestly )?repair its own launch controls/,
);
requireInDoc("no control-reconciliation pointer", /control-reconciliation\.md/);
requireInDoc("no reassessment pointer", /reassessment\.md/);
requireInDoc(
  "no raw transcript / telemetry exclusion",
  /## Persistence Boundary[\s\S]*?raw telemetry dump[\s\S]*?is invalid\./,
);
requireInDoc("no project-context-handoff pointer", /project-context-handoff\.md/);
requireInDoc("no offline validation description", /scripts\/verify-launch-result-record\.mjs/);

// 2. Shared-core policy files, including this reference, must stay provider-neutral.
for (const sharedCorePath of sharedCorePaths) {
  const contents = readRepositoryFile(sharedCorePath);
  for (const token of CONCRETE_RUNTIME_TOKENS) {
    if (contents.includes(token)) {
      failures.push(`${sharedCorePath} leaks runtime-owned token ${JSON.stringify(token)}`);
    }
  }
}

// 3. Both runtime launch mappings must point at the shared record.
for (const mappingPath of [codexMappingPath, claudeMappingPath]) {
  const mapping = readRepositoryFile(mappingPath);
  if (!mapping.includes("launch-result-record.md")) {
    failures.push(`${mappingPath} does not point at launch-result-record.md`);
  }
}

// 4. Validate representative records and self-test the failure modes.
const baseRecord = {
  schema: "launch_result_record/v1",
  profile_id: "ao-example-standard",
  requested_profile: {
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
  mapped_controls: {
    model_tier: {
      requested: "standard",
      status: "mapped",
      runtime_value_ref: "runtime-owned:codex-task-launch#mapped_controls.model",
      launched_tier: "standard",
      match: "match",
    },
    reasoning_effort: {
      requested: "medium",
      status: "mapped",
      runtime_value_ref: "runtime-owned:codex-task-launch#mapped_controls.thinking",
      launched_effort: "medium",
      match: "match",
    },
    delegation: { requested: "none", status: "mapped" },
  },
  fallback_status: "none",
  launch_state: "created",
  child_identifier: {
    value_ref: "child-task-7f3a",
    kind: "ready_child",
    parent_visibility: "returned",
  },
  control_mismatch: { detected: false, fields: [], detail: "" },
  durable_context_refs: [
    { update_type: "current_state", summary: "Child implementation task launched under the requested standard/medium posture." },
  ],
  excluded: { raw_transcripts: "excluded", provider_telemetry: "excluded_unless_synthesized" },
  post_launch_reassessment: {
    child_reported_gap: "not_applicable",
    trigger: "none",
    parent_action: "none",
    note: "a running child cannot repair its own launch controls; reconciliation and relaunch are parent-side",
  },
  next_required_action: "none",
  rationale: "Standard task, both controls mapped and read back as requested; nothing else required.",
};

const mismatchRecord = {
  ...structuredCloneSafe(baseRecord),
  profile_id: "ao-example-strong-mismatch",
};
mismatchRecord.requested_profile.model_tier = "strong";
mismatchRecord.requested_profile.reasoning_effort = "high";
mismatchRecord.mapped_controls.model_tier = {
  requested: "strong",
  status: "unavailable",
  launched_tier: "standard",
  match: "mismatch",
};
mismatchRecord.mapped_controls.reasoning_effort = {
  requested: "high",
  status: "recommendation_only",
  launched_effort: "medium",
  match: "mismatch",
};
mismatchRecord.fallback_status = "unavailable";
mismatchRecord.launch_state = "started_with_unknown_controls";
mismatchRecord.control_mismatch = {
  detected: true,
  fields: ["model_tier", "reasoning_effort"],
  detail: "Requested strong/high; child started under standard/medium.",
};
mismatchRecord.post_launch_reassessment = {
  child_reported_gap: true,
  trigger: "new_high_consequence_evidence",
  parent_action: "relaunch",
  note: "a running child cannot repair its own launch controls; reconciliation and relaunch are parent-side",
};
mismatchRecord.next_required_action = "pause_for_review";
mismatchRecord.rationale = "Strong/high controls were not enforced at launch; parent must relaunch or pause.";

function structuredCloneSafe(value) {
  return JSON.parse(JSON.stringify(value));
}

for (const [label, record] of [
  ["self-test all-mapped record", baseRecord],
  ["self-test flagged-mismatch record", mismatchRecord],
]) {
  const problems = validateLaunchResultRecord(label, record);
  if (problems.length > 0) {
    failures.push(`${label} was incorrectly rejected: ${problems.join("; ")}`);
  }
}

const negativeFixtures = {
  "missing requested_profile": (() => {
    const r = structuredCloneSafe(baseRecord);
    delete r.requested_profile;
    return r;
  })(),
  "missing mapped_controls": (() => {
    const r = structuredCloneSafe(baseRecord);
    delete r.mapped_controls;
    return r;
  })(),
  "missing fallback_status": (() => {
    const r = structuredCloneSafe(baseRecord);
    delete r.fallback_status;
    return r;
  })(),
  "missing child_identifier": (() => {
    const r = structuredCloneSafe(baseRecord);
    delete r.child_identifier;
    return r;
  })(),
  "missing next_required_action": (() => {
    const r = structuredCloneSafe(baseRecord);
    delete r.next_required_action;
    return r;
  })(),
  "requested-vs-launched model mismatch not flagged": (() => {
    const r = structuredCloneSafe(baseRecord);
    r.requested_profile.model_tier = "strong";
    r.mapped_controls.model_tier = {
      requested: "strong",
      status: "unavailable",
      launched_tier: "standard",
      match: "match",
    };
    // control_mismatch left as { detected: false, fields: [] }
    return r;
  })(),
  "requested-vs-launched effort mismatch not flagged": (() => {
    const r = structuredCloneSafe(baseRecord);
    r.requested_profile.reasoning_effort = "high";
    r.mapped_controls.reasoning_effort = {
      requested: "high",
      status: "recommendation_only",
      launched_effort: "low",
      match: "mismatch",
    };
    r.control_mismatch = { detected: true, fields: ["model_tier"], detail: "wrong field listed" };
    return r;
  })(),
  "raw child transcript embedded instead of a synthesized durable update": (() => {
    const r = structuredCloneSafe(baseRecord);
    r.child_transcript = "user: do the thing\nassistant: ok, starting...\n(500 more lines)";
    return r;
  })(),
  "raw provider telemetry embedded instead of a synthesized durable update": (() => {
    const r = structuredCloneSafe(baseRecord);
    r.provider_telemetry = { token_usage: 91234, latency_ms: [412, 508, 631] };
    return r;
  })(),
};

for (const [defect, record] of Object.entries(negativeFixtures)) {
  if (validateLaunchResultRecord(`self-test (${defect})`, record).length === 0) {
    failures.push(`self-test: "${defect}" did not fail validation`);
  }
}

if (failures.length > 0) {
  console.error("AO-022 launch result and audit record check failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("AO-022 launch result and audit record check passed.");
  console.log(
    "Verified record contract, provider neutrality across shared-core files, runtime-mapping pointers, and negative fixtures for a missing required field, an unflagged requested-vs-launched mismatch, and embedded raw transcript/telemetry.",
  );
}
