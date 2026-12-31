# Step 1: Original Author end to end
Requirements: R1, R2      Mechanical: no
Status: ✅

## What changes
- **Notion (owner's connector, approved first):** add `Original Author` (single select, no options yet) to the Recipes data source. No existing row changes.
- `lib/notion/types.ts`: `Recipe.originalAuthor: string`.
- `lib/notion/properties.ts` `mapRecipe`: `originalAuthor: select(page.properties['Original Author']) ?? ''`.
- `lib/notion/queries.ts` `fetchRecipes`: add `'Original Author'` to the wanted list (still requested only when the column exists).
- `app/(site)/cookbook/[slug]/page.tsx`: pass `originalAuthor` to `RecipePage`.
- `RecipePage.tsx`: `originalAuthor?: string` on `RecipePageRecipe`; when set, a `RecipeFact` (label "From", value the name, plain text, not a link) in the facts fragment beside Total time and Source. Nothing on cards.
- Tests first: `properties.test.ts` (present, missing, wrong type, and the full-object deepEqual gains `originalAuthor: ''`); `queries.test.ts` (requested when in the schema, dropped when absent); `RecipePage.test.tsx` (shown; absent when empty; link count unchanged). Add `originalAuthor: ''` to typed fixtures in `lib/cookbook/cards.test.ts`, `lib/feed/feed.test.ts`, `app/feed/route.test.tsx` as needed. No new test file, so `test:unit` is unchanged.
- Update the Recipes column list in `docs/plans/redesign/discovery/cms-architecture.md:21` with the new column.

## Policies that apply
core/tests-in-the-step; karpathy/think-before-coding, surgical-changes, simplicity-first, goal-driven-execution; ponytail/minimum-code, reuse-ladder; tdd/tests-first, meaningful-assertions; react/follow-existing-patterns, typed-and-complete-ui; nextjs/server-client-boundaries; notion/schema-tolerant-reads, official-api-pinned-version, read-only-site-token, structure-content-for-the-features, public-content-privacy; security/validate-at-boundaries; mantine/mantine-first.

## Verification
- `pnpm test:typecheck` → no errors.
- `pnpm test:unit` → pass, including the new mapper and query cases.
- `pnpm exec vitest run components/modules/recipe` → pass.
- `pnpm test` → all green.

## Functional checks (for the developer to try by hand)
1. Notion Recipes shows an "Original Author" select column; no existing recipe changed.
2. Pick one recipe, add an option (for example "Tanner Juby") and set it; run `pnpm dev`, open that recipe's page → "From Tanner Juby" appears beside Total time and Source.
3. Open a recipe with no author → no "From", layout unchanged.
4. Mobile width, light and dark, keyboard tab order: the page is unchanged apart from the fact; no console errors.
5. Cookbook index cards show no author.
(After the checks, keep or clear the test value; step 4 sets real authors.)

Approved: 2026-12-30

## Implementation log
- Not mine (changed before the step): `AGENTS.md` (squash-merge line, added in planning); untracked `* 2.*` duplicates (many, unrelated).
- Verify results: first run failed repo-wide only because of 312 stray untracked `* 2.*` duplicates (all identical to their originals or to HEAD; deleted with approval). After cleanup: typecheck clean, unit 318/318, components 306/306, lint and format clean. Notion column added and re-read (select, no options, no rows changed).
- Review findings and rounds: round 1: step reviewer (GPT-6 Luna), policy reviewers notion+security, tdd+core+react, karpathy+ponytail+nextjs+mantine (all GPT-6 Luna): no findings.
- Disputes (finding, both sides, your ruling and date):
- Changes requested by the developer:
