# Discovery: Code architecture for the data and recipe logic
Date: 2026-12-28      Status: active

## Question
How should Notion reads, recipe logic and the one-off migration be organised so they are testable and the UI stays thin?

## Evidence
- The project already uses `node:test` and `node:assert/strict`, with a `test:unit` script that lists suites explicitly.
- Node's built-in type stripping cannot resolve extensionless imports; the Next app uses extensionless imports everywhere.
- The linter forbids open dictionary types (`Record<string, string>`), conditional empty-object spreads and widened return types; a `Map` or `satisfies` is expected.
- `unstable_cache` with tags is the right cache API while Cache Components is off.

## Options considered
- Put everything in server components: hard to test, mixes concerns.
- Layered modules with pure functions at the core and a thin cached edge (chosen).

## Decision
- `lib/notion/`: `client.ts` (version pin), `queries.ts` (take an injected client, so tests and scripts pass a fake or real one; schema-aware), `properties.ts` (pure mappers from API pages to plain data), `slug.ts`, `types.ts`, `data.ts` (the only module with `server-only`, `unstable_cache` and the token).
- `lib/recipes/`: `ingredients.ts` (join, sections, ancestors) and `scale.ts` (`describeLine`, `lineText`), all pure.
- `scripts/content-migration/`: throwaway typed parsers and plan builders; deleted after cutover.
- Relative imports inside modules that tests load use the `.ts` extension, enabled by `allowImportingTsExtensions` in `tsconfig.json` (type-checking is `noEmit`). Modules only the Next app loads may stay extensionless (`data.ts` imports `../config`).
- Tests assert independent, hand-worked values and use real-shaped fixtures; only the Notion API is faked. A deliberately broken rule was run once to prove the parity test can fail.
- Rendering plan (step 8): our own renderer for the block types in use (text, three heading levels, bulleted and numbered lists, bookmark, image, file, divider, rich-text links and annotations); unknown blocks are logged and shown safely; images via `next/image`.

## Consequences
- The UI calls `describeLine`/`lineText` and the cached getters; it never parses text or touches Notion directly.
- New test files must be added to `test:unit` by hand.
- Scaled display rules live in one place and are covered by tests.

## Open questions
- Whether the renderer is its own package folder or lives in `components/`.

## Links
- design.md decisions 1 and 6; steps/03, steps/05; pack `react` (follow-existing-patterns), pack `nextjs` (server-client-boundaries).
