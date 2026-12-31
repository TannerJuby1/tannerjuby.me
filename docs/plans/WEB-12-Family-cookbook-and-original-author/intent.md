# Intent: Family cookbook, Original Author, add-recipe skill, PDF download
StoryId: WEB-12 (Notion Tasks board: https://app.notion.com/p/446ce5cd674081379331fe08091ff8fd)

## Why
The Juby Family Cookbook (Christmas 2006, by Lindsey Dingman) exists only as a 67-page scan. The cookbook should hold
those recipes with credit to the people who gave them, and adding a recipe should be a repeatable flow that lives in
this repo, works from a file, link or text, and replaces the lost ChatGPT skill.

## Who it is for
The owner (adds and reviews recipes); family and visitors (see who a recipe came from, print a PDF of one author's recipes).

## What done looks like
1. **Original Author**: new Recipes single-select property (options are the authors), read by `lib/notion/`, shown on the recipe page as "From <name>" and on the recipe cards ("From <name>", added 2026-12-31), with a multi-select Author filter on the cookbook index like Tags and Type (URL state, counts). The existing 46 recipes are filled from their Inspiration link (no link = owner); "Mama Juby" tag recipes get Tracie Juby, then the tag and option are removed.
2. **Add-recipe skill** (`.opencode/skills/add-recipe`, `/add-recipe`): uses Original Author, has a batch mode for the scan; proven with a link, a file and pasted text on test rows. Always shows a proposal first, never publishes, flags duplicates. Stays project-owned.
3. **Family cookbook import**: every recipe from the PDF becomes a Recipes row (catalog-joined ingredients, tags/Type from existing options, original name kept), `Published` off, after the owner approves a review list and a first-name to full-name table. No page images published.
4. **Three downloadable PDFs** (changed 2026-12-30 from filter-driven; third added 2026-12-31): the full cookbook, the Juby Family Cookbook (the 12 contributors of the 2006 scan plus Tanner Juby: Tammy Hoffman, Grandma Juby, Tracie Juby, Gayle Ann Bell, Lindsey Dingman, Kathy Juby, Great Grandma Spires, Great Grandpa Spires, Patrick Dingman, Shelby Handsborough, Holly Anne, Ame Hoffman, Tanner Juby), and one with only Grandma Juby's recipes, each linked from the cookbook index. Generated ahead of time (build/revalidation), not per visit. Grouped by Type (fixed order), cover, contents with page numbers, built from cached data, no signed Notion URLs/EXIF/GPS.

## Worries
- Handwritten/scanned OCR errors in the import: mitigated by the review list with confidence.
- Writing to Notion in bulk (rate limits, wrong rows): nothing written before approval; new rows unpublished.
- Deleting the "Mama Juby" tag is hard to reverse: only after the author is set on those rows.
- PDFs going stale after a Notion edit, and build time/size when covers are included.

## Size check
Looks like an epic (four loosely coupled capabilities), but they share one data change (Original Author). Decided: one story, ordered steps, PDF download last; if it outgrows review it is cut to WEB-13.

## Agreed
- The import runs inside this story (skill batch mode proven on the real PDF); every Notion write waits for owner approval.
- PDFs: exactly three fixed files (all recipes; the Juby Family Cookbook; Grandma Juby's), generated ahead of time from cached data, so no per-visit work or runtime limit concerns. Library `@react-pdf/renderer`, built-in Helvetica, two-pass render for contents page numbers.
- Mama Juby tag and option are removed in their own step, after the owner reviews the Original Author values.
- First names are collected from the scan first, then the owner supplies last names in one round; a name the owner does not know stays first-name only.


Approved: 2026-12-31
