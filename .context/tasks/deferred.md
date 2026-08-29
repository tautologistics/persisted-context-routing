# Deferred Tasks

Use this file for valid work that is deliberately postponed.

## Deferred

- Add adaptive orchestration telemetry, learned policy, or policy optimizer behavior.
- AO-031: add a policy feedback loop from compact launch outcomes only after launch enforcement and drift checks exist.

## Reconsider When

- The MVP policy and integration contract are stable.
- There is enough repeated task outcome data to justify adaptive learning.
- Any telemetry or learned policy proposal can preserve the AO-013 boundary: cost observations are optional, adapter-owned, and outside the required core `execution_profile`.
