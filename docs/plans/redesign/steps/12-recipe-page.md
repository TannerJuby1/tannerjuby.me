# Step 12: Recipe page: scaling and cook mode
Requirements: R9, R10, R11, R13      Mechanical: no
Status: ✅ done   (always the same mark as this step in master-plan.md)

## What changes
Goal: every recipe has a page in the Topo Dark design with its ingredients (scalable 1x, 1.5x, 2x, 3x), its instructions from the Notion page body, the source link and times, and a cook mode that keeps the screen awake. Legacy code stays untouched; the old root recipe URLs keep working until step 14.

**Facts (checked 2026-12-29 through the API):**
- 46 recipes, 582 lines: 283 have a note (almost all lowercase preparation notes such as "thinly sliced", "room temperature", "to taste"), 23 are alternatives ("or"), 51 do not scale (to taste, as needed). The scaling library (`lib/recipes/scale.ts`: `describeLine`, `lineText`, `scaleFactors`) and the join (`lib/recipes/ingredients.ts`: `linesForRecipe`, `groupLines`) exist from step 5, with 86 tests.
- Recipe bodies hold only the instructions side: 50 "Instructions" headings across the 46 pages (so the body supplies its own heading), plus "Alterations" (7) and "Notes" (4), numbered and bulleted lists, 2 images and 1 bookmark; a few recipes (for example Italian Pastas) hold several recipes as separate sections. No recipe has `Servings` or `Total time` set today, so those parts render only once you fill them in.
- Design reference: `docs/design/mockups/A-recipe-dark.html`: crumb, title, subtitle, tag chips, a sticky bar (scale control, cook mode switch, "screen will stay awake" indicator), then ingredients on the left and the body on the right.

**Decisions in this plan (flag any you disagree with):**
1. **URL.** Recipe pages are permanent at `/cookbook/<slug>` (nested, like `/portfolio/<slug>`). `getRecipePath` flips from `/<slug>` to `/cookbook/<slug>`, so the cookbook cards and the home page's featured recipes link to the new pages at once. The old root URLs (`/beef-roll`) keep working through the legacy route until step 14, which answers them with permanent redirects (step 14's line in the master plan already names portfolio; it gets recipes added).
2. **Scale is not saved in the URL.** The choice lives on the page only (reset on reload). Sharing a scaled link is out of scope.
3. **Cook mode on an unsupported browser** (no `navigator.wakeLock`, or a non-secure page): the switch is disabled and a clear message says why.
4. **The real-device check needs https.** The Screen Wake Lock API only works on secure pages, so a phone on your LAN's `http://` address will correctly say "not supported". Everything else is verified here; "the screen stays awake on a phone" is a check for a Vercel preview deploy (a functional check below).

1. **Pure logic** (`lib/recipes/`, `node:test`):
   - `describeSection`/`renderLine` helpers on top of `describeLine`: one displayed line is `{ quantity, unit, grams, name, note, alternative, scaled }`; the note follows the name after a comma; an alternative line is marked so the UI prefixes "or"; lines that do not scale are marked so the UI never accents them. Expected strings are hand-written from the live data (for example 8 tbsp butter at 2x reads "1 cup (452 g) butter"; "2 large eggs"; "salt, to taste" unchanged at 3x).
   - A wake-lock controller (`lib/recipes/wake-lock.ts`) that takes an injected `navigator`-like object and a visibility source: `enable()` requests the lock; the browser dropping the lock (tab hidden) is noticed and the lock is re-acquired when the tab is visible again and cook mode is still on; `disable()` releases it; a rejected request (low battery, denied) gives a visible "couldn't keep the screen awake" state, not a silent failure; a missing API gives `unsupported`. States: `off`, `unsupported`, `on`, `waiting` (hidden tab), `error`. Tested with fakes for every transition, including re-acquire and release on disable and on unmount.
2. **Data.** The server page reads `getRecipes()`, `getRecipeLines()`, `getIngredients()` and `getRecipeBody(recipe.id)` (all existing, tagged `notion-recipes`, 1 hour), builds the sections with `linesForRecipe` and `groupLines`, and passes plain props to the client: per line only the fields the scaling needs (quantity, max, unit, grams, grams max, measure, variant, note, scales, alternative, the ingredient name). No ingredient ids, ids of lines or other recipes' data reach the browser.
3. **Page** (`app/(site)/cookbook/[slug]/page.tsx`, server, `generateStaticParams` from `getRecipes()`, `dynamicParams = true`, `revalidate = 3600`, unknown slug gives `notFound()`, `generateMetadata` with the title and overview; the same soft-404 behaviour as the portfolio, accepted until step 14): back link to `cookbookPath`, title, overview as the subtitle, tag chips (each a link to `/cookbook?tag=...`), a facts row for servings (scaled), total time and a "Source" link (https only, `rel="noopener noreferrer"`) shown only when set; the sticky bar; two columns (ingredients left, `BlockRenderer` body right); stacked on a phone. Components under `components/modules/recipe/`: `RecipePage` (server), `RecipeIngredients` (client: the scale control, the grouped lists, "scaled to 2x" caption, and the line "Cooking times and pan sizes don't scale; check doneness." when not 1x), `CookMode` (client: switch, indicator text, unsupported and error messages). Scale control is Mantine `SegmentedControl` with 1x, 1.5x, 2x, 3x; cook mode is a Mantine `Switch`; indicator and messages use `aria-live`.
4. **Housekeeping.** `getRecipePath` flips to `/cookbook/<slug>` (its test and the cookbook and featured-recipes tests follow); the `master-plan.md` step 14 line adds recipes to the redirect note; update the `AGENTS.md` map. Nothing else in the master plan changes.

Not in this step: saving the scale in the URL, a metric/imperial switch, shopping lists, "find a recipe from what I have", print layout, the root-slug redirects and sitemap (step 14), webhooks (13).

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
- `pnpm test` → typecheck, lint, format, `node:test` and Vitest all pass: the existing 86 scaling tests unchanged; new tests for the line display helper, the wake-lock controller (enable, visibility re-acquire, disable and unmount release, rejection, unsupported) and the components (scale control updates every scaling line, to-taste lines unchanged, alternatives prefixed "or", 1x equals the recipe as written, switch disabled with a message when unsupported, source link only when https).
- Render check over live data: every one of the 582 lines rendered at 1, 1.5, 2 and 3x through the new display path with no empty, `NaN` or doubled-comma text (a script in the log, like step 5's audit).
- Stop `pnpm dev`, then `pnpm build` → passes; page count not lower than step 11's 81, plus the 46 recipe pages.
- On `pnpm start`: all 46 `/cookbook/<slug>` pages return 200; the cookbook index cards link to them; the old root URLs still return 200; an unknown slug shows the 404 page (soft, as accepted); no `X-Amz` or `amazonaws` in a recipe page; the HTML holds no ingredient ids or line ids.
- Rule check: no raw `div`/`span`/`a`/`img` or `style=` in new components without a comment; every component folder has its `.test.tsx` and `index.ts`.

## Functional checks (for the developer to try by hand)
1. Open a recipe from `/cookbook` on desktop and a phone-width window, dark then light → title, tags, ingredients grouped by their headings, instructions on the right (below on a phone), no overflow.
2. Pick 2x, then 3x, then 1x → every quantity and weight updates (8 tbsp butter becomes 1 cup at 2x), eggs pluralize, "to taste" lines do not change, 1x reads exactly as the old page; alternatives show "or".
3. Compare one recipe with its old page (for example the sourdough muffins) → same ingredients, quantities and steps.
4. Turn cook mode on at `localhost` in Chrome or Edge → the indicator says the screen will stay awake; switch to another tab and back → it is still on (re-acquired); turn it off → the indicator disappears.
5. Open the page in a browser without Wake Lock (or over a LAN `http://` address) → the switch is disabled and a message explains why.
6. **On a phone, via a Vercel preview (https):** turn cook mode on and leave it for longer than your screen timeout → the screen stays on; leave the tab and return → it still holds. (This is the one check that cannot run before a deploy.)
7. Tab through the page → visible focus on the scale control, the switch, the links; no console errors.

Approved: 2026-12-29

## Implementation log
- Preflight (2026-12-29): on `redesign/v2`; `main` 0 commits ahead of this branch; step 11 is done. Not mine (left unstaged): `docs/plans/redesign/discovery/open-questions.md` (image-cropping idea).
- Implementation (2026-12-29):
  - Tests first: `lib/notion/slug.test.ts`, `RecipeCard.test.tsx` and `FeaturedRecipes.test.tsx` changed to `/cookbook/<slug>` and failed on `getRecipePath` (`'/barbacoa'` vs `'/cookbook/barbacoa'`); `lib/recipes/display.test.ts` and `wake-lock.test.ts` failed because the modules did not exist; the `toScalableSections` test failed before the function was added; the component tests (`CookMode`, `RecipeIngredients`, `RecipePage`) failed because the components did not exist. Then the code.
  - New: `lib/recipes/display.ts` (`renderLine`, `describeSection`, `toScalableSections`, `scaledServings`, `formatMinutes`; `scale.ts` and `ingredients.ts` untouched), `lib/recipes/wake-lock.ts`, `components/modules/recipe/{RecipePage,RecipeIngredients,CookMode,RecipeFact}/`, `app/(site)/cookbook/[slug]/page.tsx`. Changed: `getRecipePath`, its href assertions (three test files, six href assertions: `slug.test.ts`, `RecipeCard.test.tsx`, `FeaturedRecipes.test.tsx`), `package.json` (`test:unit` lists the two new suites), `AGENTS.md` map, `master-plan.md` step 14 line only.
  - Design note: the facts row shows servings scaled, so the scale state and the sticky bar live in the client `RecipeIngredients`; the server `RecipePage` passes it the cook-mode switch, the time and Source facts and the body as slots (server-rendered children), so the source link is validated and rendered on the server. The client gets only the scaling fields per line plus group names (a unit test checks no ids leak).
  - Live audit (script run from stdin, nothing written to the repo; token read from `.env.local`, never printed): 46 recipes, 582 lines, 2328 renders at 1, 1.5, 2 and 3x → 0 empty, 0 `NaN`, 0 `undefined`/`null`, 0 doubled-comma, 0 odd-spacing texts; and `lead + rest` equals `lineText(describeLine(..)) + ", " + note` for all 2328.
  - Dev server (:3000): `/cookbook/mashed-cauliflower`, `/cookbook/sourdough-banana-bread`, `/cookbook/sourdough-pumpkin-cinnamon-roll-focaccia` → 200, the same slugs at the old root URLs → 200; the cookbook index links to the `/cookbook/<slug>` URLs; unknown slug `/cookbook/no-such-recipe` → 200 (the accepted soft 404); the banana bread page HTML holds 0 UUIDs and 0 `X-Amz`/`amazonaws`.
  - `pnpm test`: typecheck, lint, format clean; unit 211 pass; components 145 pass (33 files). `pnpm build`, `pnpm start` checks, browser and real-device checks not run here.
- Verify results:
- Review findings and rounds:
  - Round 1 (2026-12-29). (1) Build determinism, fixed: `siteOwnedPageIds` (derived from `cookbookPath`, `portfolioIndexPath`, `resumePath` by dropping the slash) and `withoutSiteOwnedPages` added to `lib/notion/slug.ts`, tested first (slug.test.ts failed on the missing exports), called from legacy `app/[pageId]/page.tsx` `generateStaticParams` (import plus one changed line, with a comment). (2) Notes, fixed: `;` separators display as `, `, trimmed (`lib/recipes/display.ts` `tidyNote`; `scale.ts` untouched); the new display test failed first. Live re-audit over 582 lines x 4 scales (2328 renders): 0 empty, 0 NaN, 0 undefined, 0 doubled-comma, 0 leading/trailing-comma, 0 semicolons, 0 odd spacing. (4) Log wording corrected to "three test files, six href assertions". (5) `docs/plans/redesign/discovery/open-questions.md` is an earlier, unrelated edit by the developer's session: left unstaged and not part of the step 12 commit. After the fixes: `pnpm test` passes (214 unit, 145 component; typecheck, lint, format clean). No build run (verifier does).
  - Departure: step 12 edits one line (plus its import) of legacy `app/[pageId]/page.tsx` to exclude site-owned pages from `generateStaticParams`: fixes a nondeterministic build where the legacy prerender could overwrite /cookbook, /portfolio and /resume.
- Disputes:
  - Finding 3 (RecipeFact is a one-use abstraction): disputed, partly. It is used twice, in two different components, not three times: `RecipePage.tsx:42` `<RecipeFact label='Total time'>` (server) and `RecipeIngredients.tsx:57` `<RecipeFact label='Serves'>` (client); the Source fact is an `Anchor`, not a `RecipeFact`. Two uses across the server/client split are why it is shared; inlining would duplicate the label/value markup in both. I will inline it if the reviewer still prefers.
- Changes requested by the developer:
- Final verify: `pnpm test` passes (typecheck, lint, format, `node:test` 214 pass, Vitest 33 files / 145 tests). Clean `pnpm build` passed (127/127 pages); `/cookbook`, `/portfolio` and `/resume` prerender as the new pages (prerender manifest srcRoute is the route itself, revalidate 3600) and stayed so after the revalidation window. Production server: all 46 `/cookbook/<slug>` pages and their card links 200, old root URLs 200, no ids, `X-Amz` or `amazonaws` in recipe pages or props. Live audit: 582 lines x 4 scales, no empty, `NaN`, `undefined`, doubled-comma or semicolon text.
- Reviews (GPT-6 Luna): no unresolved findings after round 2; the one `RecipeFact` dispute accepted.
- Known content issue (not code): one Notion note still reads "peeled, mashed, very, ripe" (the old page: "very ripe"); a content cleanup in Notion.
- Not done: a browser pass (mobile, light and dark, keyboard, sticky bar layering), and the real-device wake-lock check, which needs a Vercel preview over https.
- Not mine (left unstaged): `docs/plans/redesign/discovery/open-questions.md`.
