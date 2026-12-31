Family cookbook, Original Author, three cookbook PDFs and a tidier cookbook index (WEB-12)

## Intent
The Juby Family Cookbook (Christmas 2006) existed only as a 67-page scan, and recipes carried no credit to the people who gave them. This brings those recipes into the cookbook with their authors, makes adding a recipe a repeatable flow in this repo, and lets visitors download the cookbook as PDFs.

## Release note
Recipes now show who they came from ("From Tracie Juby"), and the cookbook can be filtered by author. 166 recipes from the 2006 family cookbook are added. The cookbook page groups recipes by meal type (Bread, Soup, Appetizer, ... Drink) and has a Download button for three PDFs: The Tanner Juby Cookbook, The Juby Family Cookbook and Grandma Juby's Cookbook.

## Major changes
- Original Author: a new Recipes select in Notion, read by the site, shown as "From <name>" on recipe pages and cards, with a multi-select Author filter on the cookbook (URL state, counts).
- add-recipe skill: Original Author handling plus a batch mode for scanned cookbooks (contributor names first, a review table with confidence, approved rows only, verified batches, nothing published).
- Notion data (done through the owner's connector, audited): authors for the 46 existing recipes and the "Mama Juby" tag removed; 166 recipes imported from the scan (unpublished, then published after review) with 161 new catalog ingredients; Salad added as a Type; tags cleaned up so they never repeat a Type (18 high-level tags, Fish merged into Seafood).
- Three pre-generated PDFs at /downloads (all recipes, the family book, Grandma Juby's), built with @react-pdf/renderer: cover, contents with page numbers, grouped by Type, ingredients at 1x, photos re-encoded without metadata, page border, header and footer, under 4 MB; refreshed by the Notion webhook, hourly as a fallback.
- Cookbook index: Search on its own row, Tags and Author dropdowns, Type chips in the owner's order, recipes grouped under Type headings, and a Download menu whose button shows a loader until the file has loaded.

## Functional testing
1. Open /cookbook → Search full width, then Tags and Author, then the Type chips (Bread first, Drink last, Salad after Side); recipes grouped under Type headings, alphabetical inside each.
2. Look at a few cards → "From <name>" under the title where an author is set.
3. Pick Author "Grandma Juby" → only her recipes and only the groups she has; the URL carries the filter; Clear filters resets it.
4. Open the Tags picker → 18 tags, none that is also a Type (no Dinner, Side, Dessert, Soup, Breakfast or Fish).
5. Click Download → three PDFs with recipe counts; pick one → the button shows a loader and is disabled until the file is saved, then comes back; open the PDF and check the cover, a contents entry against its page number, a recipe with a photo, the header, footer and border.
6. Open a recipe page → "From <name>" beside the facts; a recipe without an author shows nothing.
7. In Notion, untick Published on one Grandma recipe and wait for the refresh (or an hour) → it leaves the cookbook and the PDFs.

## Notes
- Steps 4, 5 and part of 7 changed live Notion data, not code; their evidence is the step logs (every write was audited by a direct query).
- Owner changes during the story are logged in master-plan.md: third PDF, Type order, PDF title and page design, author on cards, Salad Type, tags cleanup, download loading state.
- Departures from the plan: PDF routes keep maxDuration at 60 (the Vercel Hobby limit; 300 failed the first deployments), so a cold regeneration of the biggest PDF after a Notion refresh may need more than 60 s and could keep serving the older file until the next attempt (enable Fluid Compute and raise it if that shows up); PDF contents numbers use the renderer's layout data, so @react-pdf/renderer is pinned to 4.9.2.
- Build fixes made on the PR branch: the Notion client now spaces requests at least 750 ms apart across the whole process (Vercel builds were hitting Notion's rate limit), and CI no longer runs `pnpm build` (it read Notion at the same time as Vercel's build).
- Not verified: pnpm parity, an exact 390 px browser width, a failed download in a real browser (component tests cover it), the Vercel bundle itself (sharp is traced into the PDF routes), step 4's browser check.
- 126 imported recipes carry notes about missing amounts or guessed catalog matches; they are published ahead of the owner's post-review (a list is kept outside the repo).
- No story or config skips (skip: []).

Details: docs/plans/WEB-12-Family-cookbook-and-original-author/

---
## Commit log   (generated from git; stop reading here)
Plan: WEB-12-Family-cookbook-and-original-author
---
Step 1: show a recipe's Original Author as a "From" fact (TDD)

Adds an optional Original Author single-select to Recipes, reads it into the Recipe type and shows it on the recipe page. Cards are unchanged. Also records the squash-merge rule in AGENTS.md.

**Notion layer and recipe page:**
- `mapRecipe` reads the select into `Recipe.originalAuthor`; empty string when the value or the column is missing
- `fetchRecipes` requests the property only when the data source has the column
- `RecipePage` shows "From <name>" as plain text (RecipeFact) between Total time and Source; nothing when empty
- the Recipes column list in cms-architecture.md names the new column

**Notion data (owner-approved, via connector, not in the diff):**
- added the `Original Author` single-select (no options) to the Recipes data source; re-read to confirm, no rows changed

**Verification:**
- pnpm test:typecheck → clean
- pnpm test:unit → 318 pass, 0 fail
- pnpm test:components → 306 pass
- pnpm test:lint, pnpm test:format → clean

**Deviations/findings:**
- the first repo-wide run failed only because of 312 stray untracked `* 2.*` duplicate files; they were checked identical to their originals or to HEAD and deleted with approval
- reviewers (step, 3 policy groups, GPT-6 Luna): no findings
- hand checks in a browser were left to the developer's validation
---
Step 2: filter the cookbook by Original Author (TDD)

Adds an Author multi-select beside Tags on the cookbook index. Any chosen author matches, and it combines with search, type and tag. Cards still show no author.

**Filter logic and URL (lib/cookbook):**
- `CookbookFilters.authors`; `filterRecipes` keeps a recipe when its author is any chosen one
- `readFilters` reads the repeated `author` param through `pickKnown` (unknown and over-limit values dropped); `writeFilters` appends it after `tag`, so existing URLs are unchanged
- `authorCounts` reuses `tagCounts`; `RecipeCardData.author` is for filtering only

**Cookbook index:**
- Author `MultiSelect` with `Name (count)` options, hidden when no recipe has an author
- counted in the active-filter flag; "Clear filters" and the empty-state button clear it

**Verification:**
- pnpm test:typecheck → clean
- pnpm test:lint, pnpm test:format → clean
- pnpm test:unit → 320 pass, 0 fail
- pnpm test:components → 311 pass
- tests failed first: missing `authorCounts` export (node); four author component tests could not find the "Author" combobox (vitest)

**Deviations/findings:**
- `RecipeCard.test.tsx` fixture gained `author: ''` and `cards.test.ts` fixture gained `originalAuthor` (required types)
- an existing grid-cell test was widened from two cells to three, required by the new control
- reviewers (GPT-6 Luna): two non-blocking notes accepted (author options and select props repeat the Tags ones; the widened test)
- browser hand checks left to the developer's validation
---
Step 3: add-recipe skill: single-select Original Author and a batch mode for scanned cookbooks

Updates the project's add-recipe skill for the Original Author select and adds a batch workflow for the family cookbook scan. No application code changed.

**Skill (.opencode/skills/add-recipe/SKILL.md, command, .gitignore):**
- Original Author is a single-select: the author goes in as an existing option; a new option is added first (a page with an unknown value is rejected), only with the owner's yes, re-sending all current options; options are only ever added, never removed or renamed; a first-name-only contributor leaves the field empty and asks
- new "Batch: a scanned cookbook" section: scans in gitignored `source-recipes/`, pass 1 lists contributor first names and stops for full names, pass 2 review table with confidence and doubt, unreadable pages skipped, verified batches, idempotent by the duplicate check, rows unpublished, page images never stored
- duplicate checks and read-backs use `notion-search` and `notion-fetch` because Notion's shared query allowance can run out; re-check before retrying a write that looked like it failed
- `/add-recipe` mentions folders and scanned PDFs as a batch; `/source-recipes/` added to `.gitignore`

**Verification:**
- pnpm test → green (format, lint, typecheck, unit, components)
- three proving runs, each approved by the owner and re-read in Notion: a link (11 lines, new author option), a file (9 lines, second option, first survived the re-send) and pasted text (4 lines, first-name-only author left empty); all unpublished
- duplicate detection shown through search by name and source URL

**Deviations/findings:**
- the query-allowance paragraph goes beyond the plan's list (advisory, kept: it came from the runs)
- policy review (GPT-6 Luna): one blocking on notion/migrate-content-expand-then-contract fixed with an add-only sentence and withdrawn in round 2; one non-blocking on public-content-privacy accepted
- test data cleaned up with the owner's approval: 3 recipes, 24 lines, 3 catalog rows trashed; the "Elise Bauer" option removed; "Tanner Juby" kept for step 4
- the dedicated re-submit write check was not repeated (Notion query allowance exhausted); detection was shown through search
---
Step 4: write Original Author for the existing recipes and remove the "Mama Juby" tag

Notion data change only; no application code. Authors for the published recipes, then the tag the author field replaces.

**Notion (Recipes):**
- 13 Original Author options; 32 of 46 recipes set. Authors come from each source page's byline, "Tanner Juby" when a recipe has no link, and the owner's answers for unclear rows. Brand, editor and first-name-only bylines are left blank (14 recipes).
- "Mama Juby" taken off its 3 recipes (other tags kept) and removed from the Tags options.

**Verification:**
- Re-read through the site read path (fetchRecipes): 46 recipes, "Mama Juby" on 0, no other tag, title or author changed on any row → pass
- pnpm test (typecheck, lint, format, unit, 52 component files / 311 tests) → pass

**Deviations/findings:**
- No application code changed, so step review and policy review had nothing to review; the implementer agent was not used. Writes were done in the main session after the owner approved each stage.
- Tags option colours could not be read, so re-sending the options may have reset them to default (the site does not use them).
- Browser check of /cookbook left to the owner's functional checks.
---
Step 5: import the family cookbook scan (166 recipes, unpublished)

Notion data change only; no application code. Run through the add-recipe batch mode.

**Notion:**
- 11 Original Author options (24 total, earlier ones intact); 161 new catalog ingredients.
- 166 recipes from the 2006 family cookbook, Published and Featured off, with 1,379 catalog-linked ingredient lines. Skipped: 3 non-food rows (two play doughs, "Recipe For Happiness") and the family-news page.

**Verification:**
- Direct Notion query of all rows against the approved data: 212 recipes (46 existing unchanged + 166 new), 1,961 lines, every new line matching on order, ingredient, quantity and unit → pass
- Site read path still returns the same 46 published recipes → pass
- pnpm test (typecheck, lint, format, unit, 52 component files / 311 tests) → pass

**Deviations/findings:**
- Owner chose to skip per-group proposal approval and review the unpublished rows in Notion after the import; proposals were drafted by sub-agents and checked by script, not shown row by row.
- Joint credits use the first-named person; clashing titles renamed (Chicken Enchiladas (Kathy's), Pie Crust (Tammy's), Taco Soup (Tracie/Lindsey)); obvious misspellings fixed in titles.
- 126 recipes carry drafter notes (missing amounts, lines derived from the method, guessed catalog matches); they are for the owner's post-review.
- No repo code changed, so no step or policy review.
---
Step 6: three cookbook PDFs and the new Type order (TDD)

Pre-generated PDFs at /downloads: The Tanner Juby Cookbook (all published recipes), The Juby Family Cookbook (the 12 contributors of the 2006 book plus Tanner Juby) and Grandma Juby's Cookbook. Recipes are grouped by Type in the owner's order (Bread, Soup, Appetizer, Breakfast, Lunch, Dinner, Side, Snack, Dessert, Drink) from one shared function that the cookbook index will reuse in step 7.

**lib/pdf, app/downloads:**
- @react-pdf/renderer 4.9.2 (exact pin: contents numbers use the renderer's layout data); two-pass render for contents page numbers; covers re-encoded by sharp (about 600 px, no metadata); size guard (4 MB: smaller covers, then none); text made safe for Helvetica.
- Page design: ember border, header (book title, section), footer page numbers, slate-green titles (#4a5e53), long titles wrap beside the photo, no overlapping text (layout-data tests).
- Three static route handlers (force-static, revalidate 3600, maxDuration 300); Notion tag revalidation refreshes them; no Notion read per download.

**lib/cookbook:** recipeTypes reordered, groupRecipesByType added (first known type, alphabetical, unknown under Other).

**Verification:**
- pnpm test (typecheck, lint, format, 365 node tests, 55 Vitest files / 334 tests) → pass
- pnpm build + pnpm start with live Notion: 3 PDFs (259, 207 and 46 pages; 2.6 MB, 0.85 MB, 92 KB); contents numbers spot-checked; text-position audit: 0 overlaps or margin overruns; pdfinfo, pdftotext and strings checks: no Notion URL, EXIF or GPS → pass
- Rendered pages viewed by the controller (cover, contents, divider, recipe with photo, long title, long method) → pass

**Deviations/findings:**
- maxDuration 300 instead of the planned 60 (cold regeneration took 74 s under rate limiting).
- Owner changes during the step: Type order and shared grouping; title "The Tanner Juby Cookbook" (file name juby-cookbook.pdf unchanged); page design and colours after the first look at the PDFs.
- Review: load.ts redone red-green (tdd/tests-first); routes test strengthened; later rounds clean.
- Plan documents (intent, design, spec, master-plan) committed here: third PDF, Download menu, Type order, filter layout, author on cards.
- Vercel bundle not testable locally (sharp is traced into the route bundle).
---
Step 7: cookbook index grouped by Type, author on cards, Download menu, Salad Type, tags cleanup (TDD)

The cookbook index now lays out Search, then Tags and Author, then the Type chips; groups recipes under Type headings in the shared fixed order (Bread, Soup, Appetizer, Breakfast, Lunch, Dinner, Side, Salad, Snack, Dessert, Drink); shows "From <author>" on recipe cards; and has a Download menu of the PDFs with a loader that disables the button until the file has arrived. Salad is added as a Type. Notion tags were cleaned up so they never repeat a Type.

**Code:**
- CookbookIndex: filter rows, grouped sections (groupRecipesByType), Download menu (Mantine Menu with real links; with JavaScript it fetches the file, shows the loader, then saves it; a failure shows an alert and re-enables the button).
- RecipeCard shows the author; downloadLinks (lib/pdf/editions.ts) computed on the server in the cookbook page from the cached recipes (no extra Notion read).
- Salad added to recipeTypes, the cover emoji map and the add-recipe skill.

**Notion data (through the owner's connector, audited):**
- Type option Salad; 26 recipes named Salad or Slaw typed Salad first (Side removed); Cheesy Potato Casserole and Cheesy Tators also typed Dinner.
- 9 new Tags (Mexican, Cookies, Cake, Pie, Casserole, Dip, Bars, Candy, Seafood); Fish merged into Seafood; one or two high-level tags per recipe; the options Dinner, Side, Dessert, Soup, Breakfast and Fish removed (18 remain).

**Verification:**
- pnpm test (typecheck, lint, format, 369 node tests, 55 Vitest files / 346 tests) → pass
- Browser check in the in-app browser against live data: layout, grouping, From line, menu, keyboard, loader and a completed download, dark and light, no console errors → pass
- Notion audit by direct query: 212 recipes, 0 differences from the approved plan, Types and Published unchanged, no Type name in any tags → pass

**Deviations/findings:**
- Owner changes during the step: filter layout, author on cards, Salad as a Type, tags cleanup, Fish into Seafood, download loading state.
- downloadLinks carries `file` (saved file name) in addition to the planned fields.
- Not verified: an exact 390 px width, a failed download in the browser, pnpm parity.
- Plan documents (design, spec, master-plan) are committed with this step.
