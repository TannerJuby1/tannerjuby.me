---
kind: story
branch: WEB-12-Family-cookbook-and-original-author
story_id: WEB-12
epic:
epic_step:
skip: []
---
# MasterPlan: WEB-12 Family cookbook, Original Author, add-recipe skill, PDFs
Status: approved

## Summary
Add Original Author end to end, then the filter, update the skill, write authors for the existing recipes, import the family scan (unpublished), and add two pre-generated PDFs with links. Every Notion write waits for the owner's approval.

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
5. ☐ **Import the family cookbook scan**  (R6)
   - Change: first names collected, owner supplies full names, review table approved, rows written unpublished in verified batches.
   - Verify: count and spot checks against the scan; all rows `Published` off; no page images stored.
6. ☐ **Two PDFs**  (R7)
   - Change: `@react-pdf/renderer`; `lib/pdf/` selection, grouping, contents numbering; two route handlers; cover processing; size test.
   - Verify: `pnpm test`; open both PDFs (cover, contents numbers, grouping, covers, glyphs); metadata check; size under 4 MB.
7. ☐ **Download links on the index**  (R8)
   - Change: two links on the cookbook index; Grandma's hidden when no recipe has that author.
   - Verify: `pnpm test`; browser check; `pnpm parity` against local.

## Session log
- 2026-12-30 (end of day): steps 1 to 3 committed. Step 4 plan approved, not started. Notion's shared query allowance was used up (resets about an hour after use): step 4 reads through the site read path, writes through the connector, and the add-recipe skill now prefers notion-search and notion-fetch.
- 2026-12-30: intent, design and spec approved; story_id set to `ask` in config; PDFs reduced to two static files; author is a select with a filter.

Approved: 2026-12-30
