# Blockers

Record blockers, risks, and constraints that affect near-term work.

## Active Blockers

- None currently.

## Accepted Risks

- Provider model names, prices, and reasoning interfaces change quickly; keep orchestration policy vendor-neutral and route provider mappings through separate adapter files.
- Not every agent environment can actually switch models, reasoning effort, or subagents at runtime; portable skill instructions should describe abstract policy and graceful fallback behavior.
