# Project Instructions

## Project Context

When `.context/INDEX.md` exists, use the `project-context` plugin skill before substantive project work.

At task start:

1. Read `.context/INDEX.md`.
2. Use the index to choose the smallest sufficient set of context files.
3. Load additional context only when the selected files expose a concrete dependency.

After meaningful work:

1. Update durable project context when another competent agent would make a materially better future decision if it knew the result.
2. Keep context synthesized; do not turn context files into chronological logs.
3. Keep top-level context files as hubs when they grow, and split independently useful sections into breakout files.

Do not import every `.context/` file with `@path` directives. That defeats progressive disclosure.
