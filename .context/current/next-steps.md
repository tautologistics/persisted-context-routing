# Next Steps

List concrete next actions that remain relevant across sessions.

## Immediate

- Start AO-023 from `.context/topics/adaptive-orchestration/launch-enforcement.md`: add launch approval gates that run before child task creation, integrate with `human_gate`, `request_approval`, and `pause_for_review`, keep runtime-specific approval mechanics in mappings/adapters, and block launch when denied or unavailable approval would leave an unsafe fallback.

## Later

- Add validation notes or scripts if the marketplace grows beyond one plugin.
- Consider whether orchestration-specific state belongs under a project-local `.agent/orchestration/` directory or under a plugin-specific example/config path.
- Revisit optional telemetry or learned policy behavior only after repeated profile outcomes justify it.
