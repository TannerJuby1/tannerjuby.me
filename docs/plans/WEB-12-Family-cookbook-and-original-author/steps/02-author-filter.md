# Step 2: Author filter on the cookbook index
Requirements: R3      Mechanical: no
Status: ✅

## What changes
- `lib/cookbook/cookbook.ts`: `CookbookFilters` gains `authors: string[]`; `Searchable` gains `author: string`; `filterRecipes` keeps a recipe when `authors` is empty or includes its author (any-of, combined with q, type and tag); `readFilters(params, known)` reads the repeated `author` param through `pickKnown` (unknown values dropped, `maxValues`); `writeFilters` appends `author` after `tag` (existing URL strings stay the same); `authorCounts(items)` reuses `tagCounts` over non-blank authors (count desc, then name).
- `lib/cookbook/cards.ts`: `RecipeCardData.author` (filter only, never rendered), set from `recipe.originalAuthor`.
- `CookbookIndex.tsx`: an "Author" `MultiSelect` beside Tags, same props as Tags (`Name (count)` labels, searchable, clearable, `hidePickedOptions`, placeholder "Pick authors", `nothingFoundMessage` "No such author"), inside the existing `FilterRow`; **hidden when no recipe has an author**; counted in the active-filter flag; "Clear filters" and the empty-state button clear it. No width props (FilterRow test forbids `miw=`, `w={`, `maw=`, `flex=`, `grow`).
- `RecipePage.tsx:44`: the `writeFilters({...})` default gains `authors: []` (type only; chips there do not link by author).
- Tests first: `cookbook.test.ts` (any-of match, empty means all, combined with type and tag, `readFilters` known/unknown/over-limit, `writeFilters` order and round trip, `authorCounts`, full-object `deepEqual` literals gain `authors`); `cards.test.ts` (the exact `Object.keys` list gains `author`; value from `originalAuthor`); `CookbookIndex.test.tsx` (options with counts, picking an author filters the grid and sets `author=` in the URL, URL read drops unknown values, hidden when no authors, clear removes it, empty state button clears it); `lib/filters/url-filters.test.ts` only if shared code changes (not expected). No new test file, so `test:unit` is unchanged.

## Policies that apply
core/tests-in-the-step; karpathy/goal-driven-execution, simplicity-first, surgical-changes; ponytail/minimum-code, reuse-ladder; tdd/tests-first, meaningful-assertions; react/follow-existing-patterns, typed-and-complete-ui; security/validate-at-boundaries (URL `author` values: unknown and over-limit); nextjs/server-client-boundaries; mantine/mantine-first. No notion policy (the step reads the existing field only).

## Verification
- `pnpm test:typecheck` → clean.
- `pnpm test:unit` → pass, including the new cookbook and card cases.
- `pnpm exec vitest run components/modules/cookbook components/shared/primitives/FilterRow` → pass.
- `pnpm test` → all green.

## Functional checks (for the developer to try by hand)
Needs authors in Notion first (step 4 sets the real ones): give 2 or 3 recipes different Original Author options, for example "Tanner Juby" and "Tracie Juby".
1. `pnpm dev`, open `/cookbook` → an Author control sits next to Tags, options show counts. With no authors set anywhere it is absent.
2. Pick one author → only that author's recipes show; the URL has `?author=…`; reload and share the URL → same result.
3. Pick two authors → recipes from either; add a type chip or a tag → results narrow (all filters combine); an unknown `?author=Nope` in the URL is ignored.
4. "Clear filters" and the empty-state button clear the author too.
5. Mobile width, light and dark, keyboard (tab to the control, arrows, Enter, Backspace), no console errors. Cards show no author.
(Keep or clear the test authors afterwards; step 4 sets the real ones.)

Approved: 2026-12-30

## Implementation log
- Not mine (changed before the step): none (working tree clean).
- Verify results: typecheck, lint and format clean; unit 320/320; components 311/311 (repo-wide, tree clean of stray duplicates). Tests failed first: `authorCounts` export missing (node), 4 new author component tests could not find the "Author" combobox (vitest). Browser checks left to the developer.
- Review findings and rounds: round 1 (GPT-6 Luna): step reviewer no findings; core+tdd+security no findings; karpathy+ponytail+react+nextjs+mantine two non-blocking: (a) the author options mapping and MultiSelect props repeat the Tags ones (CookbookIndex.tsx:59-66), accepted: the plan asks for the same props and a shared helper for two uses is not worth it; (b) the existing grid-cell test was widened from two cells to three (CookbookIndex.test.tsx:342-364), accepted: required by adding the control.
- Plan departures: `RecipeCard.test.tsx` fixture gained `author: ''` and `cards.test.ts` fixture gained `originalAuthor` (required types).
- Disputes (finding, both sides, your ruling and date):
- Changes requested by the developer:
