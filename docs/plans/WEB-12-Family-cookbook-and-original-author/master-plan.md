---
kind: story
branch: WEB-12-Family-cookbook-and-original-author
story_id: WEB-12
epic:
epic_step:
skip: []
---
# MasterPlan: WEB-12 Family cookbook, Original Author, add-recipe skill, PDFs
Status: complete

## Summary
Add Original Author end to end, then the filter, update the skill, write authors for the existing recipes, import the family scan (unpublished), and add three pre-generated PDFs with links. Every Notion write waits for the owner's approval.

## Goals and non-negotiables
- Nothing published or written to Notion without an approved review table; imported rows stay unpublished.
- No per-visit Notion calls; no signed Notion URL, EXIF or GPS in any PDF; PDFs under about 4 MB.
- Tests inside each step (test first); new suites added to `test:unit`.

## Steps
Marks: ☐ not planned yet · 📝 step plan approved (ready to build) · ✅ done (committed)
1. ✅ **Original Author end to end**  (requirements: R1, R2)
   - Change: add the Original Author single-select to Recipes in Notion (owner's connector); `Recipe.originalAuthor`, `mapRecipe`, `fetchRecipes` property list; "From <name>" on the recipe page.
   - Verify: `pnpm test`; set one recipe's author in Notion, see "From" on its page locally; a recipe without one shows nothing.
2. ✅ **Author filter on the cookbook index**  (R3)
   - Change: `authors` in `CookbookFilters`, `?author=` read/write, counts, card filter prop, multi-select next to Tags.
   - Verify: `pnpm test`; in a browser (mobile, light/dark, keyboard, no console errors) filter, share the URL, clear.
3. ✅ **add-recipe skill: Original Author and batch mode**  (R5)
   - Change: update `SKILL.md` and command (author select and new options, batch section for scans, first-name list, review table, verified batches); `source-recipes/` gitignored.
   - Verify: run with a link, a file and pasted text on test rows (approved, then removed); duplicate case reported.
4. ✅ **Authors for the existing 46, then remove "Mama Juby"**  (R4)
   - Change: author table (clear/ambiguous/none) reviewed by the owner, written to Notion; then tag and option removed.
   - Verify: re-read Notion; the site's tag list and filters no longer show "Mama Juby"; `pnpm test`.
5. ✅ **Import the family cookbook scan**  (R6)
   - Change: first names collected, owner supplies full names, review table approved, rows written unpublished in verified batches.
   - Verify: count and spot checks against the scan; all rows `Published` off; no page images stored.
6. ✅ **Three PDFs**  (R7)
   - Change: `@react-pdf/renderer`; `lib/pdf/` selection, contents numbering; shared `groupRecipesByType` and the new Type order (Bread, Soup, Appetizer, Breakfast, Lunch, Dinner, Side, Salad, Snack, Dessert, Drink) in `lib/cookbook/`; three route handlers (all, Juby Family Cookbook, Grandma's) sharing one builder; family author list; cover processing; size test.
   - Verify: `pnpm test`; open all three PDFs (cover, contents numbers, grouping, covers, glyphs); metadata check; each size under 4 MB.
7. ✅ **Cookbook index, Download menu and Tags cleanup**  (R2, R8, R9)
   - Change: Notion tags cleanup (owner, 2026-12-31): the Type names (Dinner, Side, Dessert, Soup, Breakfast) leave the Tags options and every recipe gets one or two high-level tags, new tags only when none fits, after the owner approves the tag list; recipe cards show "From <author>" under the title when set (owner, 2026-12-31; reverses the earlier 'not on cards'); filter layout (owner, 2026-12-31): row 1 Search full width; row 2 the Tags and Author multi-select dropdowns side by side (Author only when there are authors); row 3 the Type chips as today; then the count and Clear filters. The cookbook index groups recipes by Type in the new order (shared `groupRecipesByType`, alphabetical inside a group, a heading per group, empty groups hidden under filters); a "Download" button on the cookbook index that opens a menu of the PDFs to choose from (Mantine `Menu`); the family and Grandma's items left out when no published recipe has those authors.
   - Verify: `pnpm test`; browser check (mobile, light/dark, keyboard, no console errors): open the menu, each item downloads its PDF; `pnpm parity` against local.

## Session log
- 2026-12-31 (close-out): all seven steps committed; integration verify (lint, format, typecheck, tests, build) and the plan audit passed; PR description written (`pr.md`). Not run: `pnpm parity`.
- 2026-12-31 (owner request, step 7): the Download button shows a loader and is disabled until the file has actually loaded (design 15, spec R8).
- 2026-12-31 (owner decision, step 7): the `Fish` tag is merged into a new `Seafood` tag (shellfish and fish together); the `Fish` option is removed with the five Type-name options.
- 2026-12-31 (owner decision, step 7): Salad is added as a Type (after Side) instead of a tag; the other new tags (Dip, Casserole, Cookies, Cake, Pie, Bars, Candy, Mexican, Seafood) stay as tags because Type is the meal type and tags are categories.
- 2026-12-31 (owner request, step 7): Tags cleanup added to step 7 (spec R9, design 14): remove the Type names from Tags and give every recipe one or two high-level tags.
- 2026-12-31 (owner request, step 7): the author is now shown on the recipe cards ("From <name>"); spec R2/R8, design 13 and the out-of-scope lists updated.
- 2026-12-31 (owner feedback on the first PDFs): the cover and recipe headers overlapped, and pages lacked page numbers, a margin border and a header with book name and section; added to the step 6 plan and spec R7, to be fixed before step 6 is committed.
- 2026-12-31 (owner request, step 7): filter layout is Search (full width), then Tags and Author dropdowns, then the Type chips.
- 2026-12-31 (owner request): the all-recipes PDF is titled "The Tanner Juby Cookbook" (file name unchanged: `juby-cookbook.pdf`).
- 2026-12-31 (owner request): Type order is now Bread, Soup, Appetizer, Breakfast, Lunch, Dinner, Side, Salad, Snack, Dessert, Drink for the Type chips, the cookbook index grouping (step 7) and the PDFs (step 6), from one shared function; spec R7 and R8, design 4 and 11 and the step 6 plan updated. Approvals kept (owner-requested change).
- 2026-12-31 (later): owner approved the updated documents (three PDFs, Download menu) and asked for the 166 imported recipes to be published; done through the connector (Published on, Featured still off). The site read path now returns 212 recipes; the family and Grandma PDFs will have content.
- 2026-12-31: steps 4 and 5 committed. Scope changes by the owner: a third PDF, "The Juby Family Cookbook" (the 12 scan contributors plus Tanner Juby), and in step 7 one "Download" button that opens a menu of the PDFs instead of separate links; intent, design, spec and this plan edited, so their approvals were removed and are asked again.
- 2026-12-30 (end of day): steps 1 to 3 committed. Step 4 plan approved, not started. Notion's shared query allowance was used up (resets about an hour after use): step 4 reads through the site read path, writes through the connector, and the add-recipe skill now prefers notion-search and notion-fetch.
- 2026-12-30: intent, design and spec approved; story_id set to `ask` in config; PDFs reduced to two static files; author is a select with a filter.


Approved: 2026-12-31
