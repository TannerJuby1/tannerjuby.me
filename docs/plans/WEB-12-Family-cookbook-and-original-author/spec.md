# Spec: WEB-12 Family cookbook, Original Author, add-recipe skill, PDFs

## Problem
The family cookbook exists only as a scan, recipes carry no credit to who gave them, and adding a recipe has no repeatable flow in this repo. Details: `intent.md`, `design.md`.

## Solution
An Original Author single-select on Recipes (read, shown, filterable), an updated add-recipe skill with a batch mode, the scan imported through it (unpublished), and three pre-generated PDFs reachable from one "Download" menu on the cookbook index.

## Requirements
### R1. Read Original Author
- Given a Recipes row with Original Author "Tracie Juby", when mapped, then `recipe.originalAuthor` is "Tracie Juby"; given an empty value or a data source without the column, then it is "" and nothing throws; `fetchRecipes` requests the property only when it exists.
### R2. Show it on the recipe page
- Given a recipe with an author, when its page renders, then "From <name>" appears beside the source button; given none, nothing is shown. (Cards: see R8.)
### R3. Author filter on the index
- Given recipes by several authors, when the visitor picks authors in the multi-select, then only recipes by any chosen author show, counts match, and the URL `?author=` round-trips (unknown values dropped, combined with q, type and tag; "Clear filters" clears it).
### R4. Authors for the existing 46
- Given the author table the owner approved, when written, then each recipe has that author (Inspiration site/author; owner when no link; Tracie Juby for "Mama Juby"); ambiguous rows stay blank. Then the "Mama Juby" tag is removed from those recipes and its option deleted, and the site renders without it.
### R5. add-recipe skill
- Given a link, a file or pasted text, when run, then it shows a proposal (including Original Author, adding a new select option when needed) and writes only after approval, leaving `Published` off; duplicates by title or source link are reported, not created.
- Given a scanned PDF, when run in batch mode, then it lists first names from the scan, shows a review table (name, author, section, confidence, doubts) and writes only approved rows in verified batches; unreadable pages are listed and skipped.
- Proven with a link, a file and pasted text on test rows (removed afterwards).
### R6. Import the family cookbook
- Given the owner's first-name to full-name table (scan "Grandma" maps to "Grandma Juby") and an approved review table, when imported, then each recipe is a Recipes row with catalog-joined ingredients, instructions, existing tags and Type, the original name, its author, and `Published` off; no page image is stored or published.
### R7. Three PDFs
- Given published recipes, when `/downloads/juby-cookbook.pdf`, `/downloads/juby-family-cookbook.pdf` or `/downloads/grandma-juby-recipes.pdf` is requested, then a PDF returns with a cover ("The Tanner Juby Cookbook", "The Juby Family Cookbook" or "Grandma Juby's Cookbook" plus the date), a contents list with correct page numbers, recipes grouped by Type (Bread, Soup, Appetizer, Breakfast, Lunch, Dinner, Side, Salad, Snack, Dessert, Drink; first type only; alphabetical), every page (except the cover) with a header (book title, current section) and a footer page number, a thin accent border inside the margins, and no overlapping text; each recipe with title, author, times and servings, ingredient lines at 1x and instructions; the family PDF holds only recipes whose author is one of the 13 listed in `design.md` (Tanner Juby and the 12 scan contributors; exact, case-insensitive); Grandma's holds only author "Grandma Juby" (exact, case-insensitive).
- Given a recipe cover, when the PDF is built, then the photo is included downscaled (metadata stripped); a failed cover omits only the photo. The PDF contains no signed Notion URL, EXIF or GPS; a PDF over about 4 MB fails a test.
- Given a visitor clicks download repeatedly, then no Notion request happens per click; regeneration happens only on revalidation (webhook, else hourly).
### R8. Links on the index
- Given the cookbook index, then each recipe card shows "From <name>" (small text under the title, only when the recipe has an author; it must not make cards uneven or clip), and the filters are laid out as: Search full width; the Tags and Author multi-select dropdowns on the next row; the Type chips below them. Recipes are grouped under their Type in that same fixed order (a recipe with several types goes under its first; alphabetical inside a group), the Type filter chips follow that order, and the PDFs use exactly the same grouping and order (one shared function). It also shows one "Download" button that opens a menu with the PDFs to choose from (the full cookbook, The Juby Family Cookbook, Grandma Juby's Cookbook), each item a link that downloads that file; the family and Grandma items are left out when no published recipe has one of those authors, and the button is not shown if the menu would be empty. The menu works with keyboard and screen readers and on mobile. While a file is being fetched the button shows a loader and is disabled (the first request after a refresh can take a while), and it is enabled again when the file has arrived or the request failed (a short error message is shown, and the file stays reachable as a plain link).

### R9. Salad is a Type; Tags are high-level and do not repeat Types
- Given the Type list (Breakfast, Lunch, Dinner, Side, Salad, Appetizer, Soup, Dessert, Bread, Snack, Drink; Salad added by the owner 2026-12-31, shown after Side in the fixed order) and the 26 recipes named Salad or Slaw getting Type Salad first (Side removed, other types kept), when the cleanup is done, then the `Tags` options no longer contain any Type name (Dinner, Side, Dessert, Soup, Breakfast are removed), and `Fish` is merged into `Seafood` (the `Fish` option is removed too), and every recipe has one or two high-level tags (main ingredient, cuisine or method, in the style of the existing Beef, Chicken, Pasta, Italian, Baking, Sourdough, Crock Pot), new tags created only when no existing tag fits. No recipe loses its Type, none is unpublished, and the owner has approved the tag list before it is written.

## Decisions
See `design.md` (library `@react-pdf/renderer`, static route handlers, exact-match Grandma and family-author rules, Notion writes via the owner's connector only).

## Latitude
PDF layout and typography; component placement of the author select and download links within the existing index style; file names; concurrency limit for cover fetches.

## Testing decisions
Test first (tdd pack). `node:test` for mapper, queries, filters, PDF selection/grouping/contents numbering, route response headers and size; Vitest for the filter, "From" line and links. New suites added to `test:unit`. PDF visual check in a viewer; index in a browser (mobile, light/dark, keyboard, no console errors). Data steps verified by re-reading Notion.

## Out of scope
RSS/structured-data author, filter-driven PDFs, publishing imported rows or page scans, a Notion write path in the site.

## Risk profile
- Packs that apply: core, karpathy, ponytail, tdd, react, security, nextjs, notion, mantine
- Stakes: high because it publishes PDFs of personal family content and changes live Notion data (tag deletion, bulk import)
- Concerns no policy covers: PDF size, contents and cover-processing safeguards; accuracy and approval of family attribution and scan transcription (covered by the review tables and the 4 MB test)


Approved: 2026-12-31
