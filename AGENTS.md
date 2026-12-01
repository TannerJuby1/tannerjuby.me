## Conventions

- use `pnpm`
- use modern typescript (esm, no commonjs)
- no semicolons
- oxfmt for formatting (`pnpm fix:format`)
- oxlint for linting (`pnpm fix:lint`)

## Working rules

Read and follow the relevant rules before starting work. Paths are relative to the repository root.

- Always: [Karpathy guidelines](docs/agents/karpathy-guidelines.md)
- Planning substantial or multi-session work: [Planning](docs/agents/planning.md)
- Writing or changing application code: [Existing patterns](docs/agents/existing-patterns.md) and [Testing](docs/agents/testing.md)
- Changing links, routes, or Notion URL mapping: [Internal navigation](docs/agents/internal-navigation.md)

Project-local skills live in `.opencode/skills/`: use `diagnosing-bugs` for debugging and performance regressions, and `handoff` when asked to prepare another session to continue the work.

These rules and skills are adapted from the shared `~/Documents/Development/AI` library. The checked-in copies are self-contained; edits should reflect this project's current implementation.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
