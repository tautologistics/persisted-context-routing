# Deferred Tasks

Use this file for valid work that is deliberately postponed.

## Deferred

- Add adaptive orchestration telemetry, learned policy, or policy optimizer behavior.
- AO-013: explore optional cost accounting only after runtime mappings exist and repeated evaluation data justifies the extra policy surface.

## Reconsider When

- The MVP policy and integration contract are stable.
- There is enough repeated task outcome data to justify adaptive learning.
- AO-010 has produced at least one runtime mapping that could measure or estimate cost without changing the required core `execution_profile`.
