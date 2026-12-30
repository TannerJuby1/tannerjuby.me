# Step 11: Cookbook index with search and filters
Requirements: R8, R3      Mechanical: no
Status: ✅ done   (always the same mark as this step in master-plan.md)

## What changes
Goal: `/cookbook` lists every published recipe, with instant search and multi-tag filtering whose state is in the URL (`?q=pasta&tag=Dinner`), so Back, Forward and shared links work. Recipe pages are step 12; legacy code stays untouched. The static `app/(site)/cookbook/page.tsx` replaces the legacy `/cookbook` page, as `/portfolio` and `/resume` did.

**Facts (checked 2026-12-29 through the API):** 46 recipes, all with at least one tag; 16 tags (Dinner 25, Baking 16, Sourdough 14, Dessert 13, Side 8, Chicken 6, Breakfast 6, Beef 5, Crock Pot 5, Soup 4, Pasta 3, Fish 3, Mama Juby 3, Italian 2, Smoker 2, Pork 2). No recipe has a page icon, a cover, `Servings` or `Total time (min)` set yet; 3 have an `Overview`; none is `Featured` (so the home page's cookbook section is empty until you tick some in Notion). The ingredient data exists (210 ingredients, 582 lines, joined in `lib/recipes/`).

**Decisions in this plan (flag any you disagree with):**
1. **Presets are tags.** The four presets from the old site (Sourdough, Dinners, Desserts, Mama Juby) each map one to one onto a tag (Sourdough, Dinner, Dessert, Mama Juby), so the index shows all 16 tags as chips with counts, most used first, and no separate preset store is needed. The "presets from Notion views" idea stays on the Notion board (WEB-6) for later. This closes the master plan's "presets (decision pending)".
2. **Search covers ingredients too.** The mockup's search reads "Search recipes, ingredients, tags", so the haystack is title, overview, tags and each recipe's ingredient names and aliases. It is also diacritic- and case-insensitive ("jalapeno" finds "Jalapeño"). Ingredient matching by family ("butter" finds "unsalted butter") belongs to the parked "find a recipe from what I have" task and is not built here.
3. **Cards link to the recipe's current URL.** Recipe pages do not exist until step 12, so cards link to the working legacy root URL (`/<slug>`) through one helper, `getRecipePath(slug)` in `lib/notion/slug.ts`. Step 12 flips that helper to the nested `/cookbook/<slug>` (the same pattern as the portfolio) and step 14 redirects the old root URLs. The home page's featured recipes switch to the same helper.
4. **Cards show what exists.** Title, up to 3 tags, the overview when set, and servings or total time when set; a page icon (emoji) as the tile when set. No cover photos: page covers are signed Notion URLs and are not served here (no recipe has one).
5. **Not built:** sort and "match any" controls from the mockup (newest first, tags narrow); the `/` keyboard shortcut.

1. **Pure logic** (`lib/cookbook/`, `node:test`, real-shaped fixtures):
   - `buildSearchText(recipe, ingredientNames)` and `filterRecipes(items, { q, tags })`: every word in `q` must match somewhere in the haystack (case and diacritics ignored); tags match ALL selected (narrowing); empty filters return everything in the original order.
   - `readFilters(searchParams, knownTags)` / `writeFilters(filters)`: `?q=pasta&tag=Dinner&tag=Italian`; `q` capped at 100 characters, at most 8 tags, unknown tags and malformed percent-encoding ignored, never throws; round-trips.
   - `tagCounts(recipes)`: most used first, then by name.
   - Reuse the portfolio's code where it is generic: if its URL-sync helpers and `tagCounts` can be shared without changing behaviour (the portfolio's tests stay green and unedited), extract them; otherwise copy with a one-line note saying why. No behaviour change to the portfolio either way.
2. **Data.** The server page reads `getRecipes()`, `getRecipeLines()` and `getIngredients()` (all existing, tagged `notion-recipes`, 1 hour) and builds the plain card props plus each recipe's search text on the server, so the client never sees ingredient ids or lines.
3. **Page** (`app/(site)/cookbook/page.tsx`, static, `revalidate = 3600`, metadata "Cookbook"): heading block (eyebrow "Juby Cookbook", "Ingredients and steps.", "Forget the 20 minute essay. Just the recipe.", from the approved mockup) and `components/modules/cookbook/CookbookIndex/` (client, because it holds filter state) with `RecipeCard`. Controls: search box, tag chips with counts (a labelled group), "N of 46 recipes" (`aria-live`), a clear button, and an empty state ("Nothing matches. Clear filters"). Filters live in the URL (`q`, repeated `tag`), inside Suspense as the installed docs require; the static HTML is the full unfiltered list, so all 46 recipe links are in the page source.
4. **Housekeeping.** `getRecipePath` in `lib/notion/slug.ts` (+ test), used by `FeaturedRecipes`; `cookbookPath` constant used by the header nav (`SiteHeader.tsx:23`) and the home section's "all recipes" link (`FeaturedRecipes.tsx:33`), which both hold the literal today; update the `AGENTS.md` map.

Not in this step: recipe pages, scaling and cook mode (12); the nested `/cookbook/<slug>` URLs and the root redirects (12, 14); sort, "match any", family-aware ingredient matching, presets from Notion; cover images; webhooks (13).

## Policies that apply
- core: tests-in-the-step, no-secret-leakage
- karpathy: goal-driven-execution, simplicity-first, surgical-changes, think-before-coding
- ponytail: minimum-code, reuse-ladder
- tdd: tests-first, meaningful-assertions
- react: follow-existing-patterns, typed-and-complete-ui
- security: validate-at-boundaries
- nextjs: choose-revalidation-on-purpose, read-installed-docs-first, server-client-boundaries, internal-links, secrets-stay-on-the-server
- notion: official-api-pinned-version, public-content-privacy, read-at-revalidation-not-per-visit, read-only-site-token, schema-tolerant-reads, stable-urls, structure-content-for-the-features
- mantine: mantine-first, style-props-then-scss-modules, atomic-component-folders

## Verification
- `pnpm test` → typecheck, lint, format, `node:test` and Vitest all pass, including the new suites (filter semantics with hand-written expectations, accent and case folding, ingredient hits, URL bounds and round trip, tag counts order, component tests for chips, count, empty state and Back/Forward restore against a mocked URL).
- Stop `pnpm dev`, then `pnpm build` → passes; page count not lower than step 10's 81.
- On `pnpm start`: `/cookbook` returns 200 and its HTML holds all 46 recipe links; every one of those 46 links returns 200 (legacy root URLs); `/cookbook?q=pasta&tag=Dinner` and a malformed query return 200; no `X-Amz` or `amazonaws` in `/cookbook`; `/`, `/portfolio`, `/resume` still return 200.
- Search spot checks (unit): "jalapeno" finds the Jalapeño popper meatballs; an ingredient word found only in ingredient lines finds its recipe; two selected tags narrow the list.
- Rule check: no raw `div`/`span`/`a`/`img` or `style=` in new components without a comment; every component folder has its `.test.tsx` and `index.ts`.

## Functional checks (for the developer to try by hand)
1. Open `/cookbook` on desktop and a phone-width window, dark then light → all 46 recipes, newest first, tag chips with counts, no overflow, Cookbook active in the header.
2. Type "pasta" → the list narrows instantly; type "jalapeno" → the Jalapeño recipe appears; type an ingredient you know ("heavy cream") → recipes using it appear.
3. Click Dinner then Beef → only recipes with both tags remain and the URL shows `?tag=Dinner&tag=Beef`; press Back and Forward → the filters follow; reload and open the URL in a new tab → same list.
4. Search "zzzz" → the empty state with a clear button, no console errors.
5. Open a recipe card → the recipe loads (the old page for now) and Back returns to the filtered list.
6. Add an emoji icon to one recipe in Notion and revalidate → it appears as the card tile; tick Featured on a few recipes → the home page's cookbook section fills.
7. Tab through the index → visible focus, chips and cards reachable by keyboard.

Approved: 2026-12-29

## Implementation log
- Preflight (2026-12-29): on `redesign/v2`; `main` 0 commits ahead of this branch; step 10 is done. Not mine (left unstaged): `docs/plans/redesign/discovery/open-questions.md` (image-cropping idea).
- Implementation (2026-12-29): tests first (`lib/cookbook/cookbook.test.ts`, `cards.test.ts`, the `getRecipePath`/`cookbookPath` test in `slug.test.ts` failed on missing modules/exports; the two component suites failed on missing components), then `lib/cookbook/`, `RecipeCard`, `CookbookIndex`, `app/(site)/cookbook/page.tsx`, header and featured-recipes links via the helpers, AGENTS.md map. Portfolio helpers (`readFilters`, `writeFilters`, `tagCounts`) were copied, not shared: the portfolio versions are typed to type/tag filters and its tests must stay unedited. `pnpm test` passes. Dev server `/cookbook`: 200, 46 recipe links in the HTML, no `amazonaws`/`X-Amz`; `?q=pasta&tag=Dinner`, a malformed query, `/`, `/portfolio`, `/resume` all 200. `pnpm build` and `pnpm start` checks left to the verifier.
- Verify results:
- Build note: the legacy [pageId] generateStaticParams still lists /cookbook, /portfolio and /resume, so prerender-manifest.json records them with srcRoute /[pageId] and revalidate 10; on `next start` the new static pages serve with s-maxage=3600 and do not flip back after 10 s (checked 2026-12-29); verify on a Vercel preview before cutover (step 14).
- Review findings and rounds:
  - Round 1, tdd/meaningful-assertions (fixed): the malformed-encoding test in `lib/cookbook/cookbook.test.ts` now asserts exact values: `q=%E0%A4%A&tag=%25&tag=Dinner&tag=zz` with known `['Dinner','Beef']` gives `q` = `"�%A"` and tags `['Dinner']`; `q=%&tag=%` gives `q` `"%"`, no tags. The over-long q test now asserts `'a'.repeat(100)` (not only the length); the 8-tag cap asserts the exact first 8. The expectations were hand-written from the input and checked against what `URLSearchParams` decodes. The test passed on first run (the behaviour already existed), so there was no red step for this one.
  - Round 1, ponytail/reuse-ladder (fixed, extracted): new `lib/filters/url-filters.ts` (`tagCounts`, `pickKnown(values, known, max)`, `readQuery(params, maxLength)`) with its own tests (written first, failed on the missing module). `lib/portfolio/portfolio.ts` and `lib/cookbook/cookbook.ts` delegate to it; both keep their public API and return shapes (each module re-exports `tagCounts`; portfolio keeps cap 10, cookbook cap 8). `git diff --stat -- lib/portfolio components/modules/portfolio` shows only `lib/portfolio/portfolio.ts`: portfolio tests and components unedited and green. `pnpm test`: 183 `node:test`, 120 Vitest pass.
- Disputes: none in round 1.
- Changes requested by the developer:
- Final verify: `pnpm test` passes (typecheck, lint, format, `node:test` 183 pass, Vitest 29 files / 120 tests). `pnpm build` passed (81/81 pages) before the shared-helper extraction; not re-run after it. Production server: `/cookbook`, query and malformed query 200, all 46 recipe links 200, no `X-Amz`, `amazonaws`, `Ingredient lines`, `sourceUrl` or `coverUrl` in the page or payload; `/`, `/portfolio`, `/resume` 200, `/blog` 308.
- Reviews (GPT-6 Luna): no unresolved findings after round 2; no disputes.
- Not done: a browser pass (mobile, light and dark, keyboard, Back/Forward).
- Not mine (left unstaged): `docs/plans/redesign/discovery/open-questions.md`.
