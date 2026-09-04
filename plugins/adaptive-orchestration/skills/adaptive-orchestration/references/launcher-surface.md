# Launcher Surface

Use this reference when a person invokes the installed adaptive-orchestration
plugin to prepare a possible child launch. It packages the existing launch
contracts into one skill flow; it does not add a generic adapter API, MCP tool,
or dispatch mechanism.

## Plugin-Invoked Preparation Entry Point

Ask the installed `adaptive-orchestration` skill to prepare a launch for a
bounded task. The request must name the objective, scope, desired output,
available context, verification expectations, and any known side-effect or
approval boundary. The skill then composes existing contracts in this order:

1. Resolve the minimum durable context through `project-context`.
2. Assess the task into an abstract execution profile using the existing policy.
3. Produce the directive defined by `launch-contract.md` and use the matching
   fixture from `launch-directive-fixtures.md` as a checkable shape.
4. Resolve a runtime-owned mapping through `cross-agent-mapping-registry.md`,
   validate its schema and freshness through `mapping-drift-checks.md`, and use
   fresh normalized runtime capability evidence.
5. Compile the portable abstract prompt through `child-prompt-compiler.md`.
6. Evaluate whether child creation is allowed through `launch-approval-gates.md`.
7. Return the prepared directive and a no-dispatch result shape from
   `launch-result-record.md`; use `end-to-end-launch-scenarios.md` for the
   focused offline composition check.

Preparation does not create a child, queue setup, or prepare a manual dispatch.
Only an explicit, separately authorized parent dispatch action may create a
child after fresh runtime evidence, an adequate mapped fallback, and a granted
approval gate permit it. Concrete model names, effort values, flags, UI labels,
identifiers, and dispatch mechanics stay in runtime-owned mappings.

## Codex Usage

Use a prompt such as:

```text
Use the installed adaptive-orchestration skill to prepare a launch directive
for this bounded task: <objective>. Scope: <included area and non-goals>.
Route only the context needed to decide the execution profile. Require
<verification>. Do not create a task; report the prepared directive, the
approval decision, fallback, and next required action.
```

### Codex: automatic preparation and separate dispatch

**Automatic:** the skill can route context, select the abstract profile,
compile the abstract child prompt, evaluate the existing approval boundary, and
return a prepared no-dispatch result.

**Manual or approval-gated:** a parent must separately confirm fresh
runtime-owned controls and explicit authority before attempting child creation.
If the selected mapping reports an unavailable or inadequate control, the
parent records the prescribed no-launch, review, or block outcome instead.
The runtime-owned Codex mapping is the only place that describes an authorized
programmatic creation request and its ready versus queued identifier handling.

## Claude Code Usage

Invoke the installed skill with a request such as:

```text
/adaptive-orchestration:adaptive-orchestration
Prepare, but do not dispatch, a launch for: <objective>.
Scope: <included area and non-goals>.
Route the minimum durable context and require <verification>.
Return the abstract profile, control statuses, approval decision, fallback,
and next required action.
```

### Claude Code: automatic preparation and separate dispatch

**Automatic:** the skill can prepare the same abstract directive, prompt,
approval decision, and no-dispatch audit shape as the Codex flow.

**Manual or approval-gated:** an outer launcher may attempt a separately
authorized runtime-owned launch only after fresh capability and mapping evidence
supports it. A desktop session handoff remains a human action unless the target
runtime exposes and verifies the needed pre-dispatch controls. When the
available path offers only recommendation guidance or an inadequate fallback,
the parent pauses or blocks rather than claiming enforcement.

## Installation And Validation

Install the plugin from this repository's marketplace before invoking the
examples above. For Claude Code, from the repository root:

```sh
claude plugin marketplace add .
claude plugin install adaptive-orchestration@persisted-context-routing
```

For Codex, use the repository marketplace manifest at
`.agents/plugins/marketplace.json` and enable the `adaptive-orchestration`
plugin through the active Codex marketplace surface. Do not invent a
version-specific command when the local surface does not expose one.

Validate the Claude marketplace and the packaged launch flow from the repository
root:

```sh
npx -y @anthropic-ai/claude-code plugin validate .
node scripts/verify-launcher-surface.mjs
```

Also run the focused checker named by each touched launcher, mapping, approval,
prompt, result, or scenario contract. These checks are offline; none creates a
child or replaces the explicit authorization boundary.
