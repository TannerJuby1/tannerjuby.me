# Testing and verification

Adapted from `rules/general/testing/testing-standards.mdc` in the shared AI library. Applies to implementation and verification work.

## Choose checks that prove the change

- For non-trivial behavior changes and bugs, add or update a regression test at the boundary that observes the behavior. Confirm it fails for the intended reason before fixing the implementation where practical.
- Use `node:test` and `node:assert/strict` for deterministic utilities and data transformations, following `lib/merge-navigation-record-maps.test.ts`.
- Assert independent expected results, not values recomputed with the implementation's own algorithm. Cover relevant empty, missing, duplicate, stale, or malformed data cases.
- Exercise real internal code. Mock external APIs, time, or unavailable browser capabilities only where necessary; avoid assertions that merely confirm mock calls.
- For visual or interaction changes, verify the affected page in the browser, including relevant mobile layout, light/dark themes, keyboard interaction, and hydration or console errors.
- Do not add tests for reversible, low-impact edits or tests that mirror implementation. Choose focused checks instead.
- Do not introduce a new test framework just to satisfy this rule.

## Project commands

Run from the repository root using the Node version in `.nvmrc` and pnpm.

| Command | Purpose |
| --- | --- |
| `pnpm test:unit` | Existing record-map regression tests |
| `pnpm test:typecheck` | TypeScript checking |
| `pnpm test:lint` | oxlint checks |
| `pnpm test:format` | oxfmt checks |
| `pnpm test` | All configured checks above |
| `pnpm build` | Production build when rendering, routing, or build behavior warrants it |

`test:unit` currently names a single test file explicitly. When adding another suite, update that script to include it; do not assume automatic discovery. A focused existing-style invocation is `node --experimental-strip-types --test lib/merge-navigation-record-maps.test.ts`.

Use `pnpm fix:format` and `pnpm fix:lint` for fixes, scoping file arguments where supported to avoid unrelated churn.

## Completion

- Run relevant checks and inspect failures before changing assertions. Only update expectations when requirements changed or the old test was incorrect.
- If a build or live check depends on unavailable Notion content, environment configuration, or network access, report that limitation separately from code failures.
- State checks actually run and their outcomes. Stop repeating passing checks unless new edits or unresolved concerns justify another run.
