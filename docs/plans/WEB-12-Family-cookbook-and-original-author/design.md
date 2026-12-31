# Design: WEB-12

## Decisions
1. **Original Author** is a Recipes **single-select** property in Notion (options = authors), added through the owner's connector (the site token stays read-only). `Recipe.originalAuthor: string` (`lib/notion/types.ts`), mapped with the existing `select` helper in `mapRecipe`, added to the wanted-property list in `fetchRecipes`; absent column reads as empty (schema-tolerant). New authors become new select options (the skill adds them).
2. **Display and filter**: "From <name>" on the recipe page, beside the source button in the facts group (like the Inspiration link); not on the card. The cookbook index gets a multi-select **Author** filter next to Tags: `authors` in `CookbookFilters`, URL param `author`, counts, same read/write/`pickKnown` path as tags (`lib/cookbook/cookbook.ts`, `lib/filters/url-filters.ts`), a card prop for filtering only. A recipe matches when its author is any of the chosen ones.
3. **Two PDFs**, linked from the cookbook index: all recipes, and Grandma Juby's (`originalAuthor` equals "Grandma Juby", case-insensitive, trimmed). Two static route handlers (`app/downloads/juby-cookbook.pdf/route.ts`, `grandma-juby-recipes.pdf/route.ts`) built from the cached getters, revalidated like `app/feed/route.ts`. Visitors hit the CDN copy, never Notion; Notion is read once per regeneration.
4. **PDF content** (`lib/pdf/`, pure and tested): select recipes, group by Type in the fixed order, a recipe with several types goes under its first only, alphabetical inside a type; cover (title, date), contents with page numbers (two-pass render), each recipe: title, Original Author, times and servings, ingredient lines at 1x, instructions. Library `@react-pdf/renderer`, built-in Helvetica; glyph check (fractions, degree sign) is part of the step.
5. **Covers in the PDF**: included when a recipe has one, fetched in-process, downscaled with `sharp` (about 600 px JPEG, metadata stripped), limited concurrency; a failed cover just omits the photo. No signed Notion URL is stored in the PDF.
6. **add-recipe skill**: add a "Batch: scanned PDF" section (page images, first-name list collected first, review table with confidence, writes in approved batches), Original Author property handling, and the duplicate rule; stays in `.opencode/skills/add-recipe/`.
7. **Data changes are their own approved steps**: create the property; author table for the existing 46 reviewed once, then written; remove the "Mama Juby" tag and option last; import the scan (rows unpublished) after the first-name to full-name round.
8. Tests: mapper and query tests, `RecipePage` component test for "From", node tests for PDF selection, grouping and contents numbering, a route test for the PDF response headers; add new suites to `test:unit`.

9. **Agreed details**: PDFs hold Published recipes only. Size: if a PDF is over about 4 MB, covers are downscaled harder, then dropped; a test fails so it is noticed. Cover titles "The Juby Cookbook" and "Grandma Juby's Cookbook" with the generation date. Import review rows carry high/medium/low confidence with the doubt noted; the owner corrects or skips medium/low rows; unreadable pages are listed and skipped. Existing-46 author table marks rows clear/ambiguous/none; ambiguous stay blank until the owner decides. Writes are idempotent by duplicate check and each batch is re-read before the next. Up to an hour of PDF staleness is acceptable if revalidation does not refresh the routes. Grandma's PDF takes only the exact author "Grandma Juby" (the owner's first-name table maps the scan's "Grandma" to it); other first-name-only authors stay as printed. First names are collected from the scan first; the owner supplies last names in one round.

## Frontier
- Whether a revalidation tag refreshes a static route handler's output in this Next.js version (check `node_modules/next/dist/docs` in the PDF step); fallback is `revalidate = 3600` like the feed.
- The scan: https://drive.google.com/file/d/1pw2EVqe7JKJQ4J6cU-kenOgD6iF5KkXO/view (import step downloads it into gitignored `source-recipes/` if access allows, else the owner saves it there).
- Covers in the PDF raise Notion reads per regeneration (one page fetch per cover). Limited concurrency and the existing rate-limit handling apply; revisit if regeneration is slow.

## Out of scope
Author on cards, filter-driven PDFs, RSS/structured data author, per-filter PDFs, publishing imported rows, publishing page scans.

Approved: 2026-12-30
