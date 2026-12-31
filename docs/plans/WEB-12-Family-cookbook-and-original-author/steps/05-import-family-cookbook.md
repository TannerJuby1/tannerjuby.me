# Step 5: Import the family cookbook scan
Requirements: R6      Mechanical: no
Status: ✅

## What changes
No application code. Live Notion data only, run through the `add-recipe` skill's **Batch** section (`.opencode/skills/add-recipe/SKILL.md`), each stage after the owner's yes:
1. **Scan in place.** The owner puts the PDF in the gitignored `source-recipes/` (nothing is there yet). Pages are rendered only into the session scratchpad, never into the repo, Notion or the site.
2. **Pass 1, first names.** Read every page; list each contributor first name with counts and the pages. **Stop.** The owner replies with full names in one round (a name they do not know stays first-name only; "Grandma" becomes "Grandma Juby" only when they say so).
3. **Pass 2, review table.** One row per recipe: name, author, section, page, confidence (high/medium/low), doubt. Unreadable pages are listed and skipped. The owner corrects it and skips medium/low rows they do not want. Duplicates against the 46 existing recipes (and each other) are reported by title, not created.
4. **Proposals** for the approved rows (properties, ingredient lines as the reader sees them, method in condensed own words, new catalog ingredients and new select options, flagged guesses), in groups the owner picks.
5. **Write** approved rows only, in verified batches: new Original Author options first (re-send all current options plus new ones, re-read), new catalog Ingredients, the Recipes row (`Published` off, `Featured` off, `Date added` today), then the Recipe Ingredients lines in batches of at most 20. Re-read each batch (property values, line count, `Order` 1..n, every line has an Ingredient) before the next batch.
6. **Audit** through the site's read path plus `notion-fetch`: count of new rows equals the approved table, every new row unpublished, none of the 46 existing rows changed, option list intact.

Repo changes: this plan file and `master-plan.md` only. `.gitignore` already ignores `/source-recipes/`.

## Policies that apply
Added by me (controller): recon and curator were not started because the step touches no code and the paths are the ones step 3 already surveyed; the list is the step 3/4 list plus the batch risks. karpathy/goal-driven-execution; core/no-secret-leakage (the connector is used for writes; the site's read-only token only for reads; no token printed); notion/read-only-site-token; notion/public-content-privacy (family names and transcriptions: nothing published, rows unpublished, page images never stored); notion/migrate-content-expand-then-contract (options only added, never removed; no existing row touched); notion/schema-tolerant-reads and structure-content-for-the-features (existing Type and Tags only, Unit only from the live list, ingredient lines catalog-joined). Not applicable: ponytail, tdd, react, security, nextjs, mantine (no application code).

## Verification
- After step 5: the number of Recipes rows added equals the approved rows; every new row has `Published` off and `Featured` off; each has the approved author, Type, Tags and a body of numbered steps; each has its ingredient lines with `Order` 1..n, all linked to the catalog.
- No existing row changed: the 46 existing recipes' tags, authors and `Published` read the same before and after (read path, compare to the saved step-4 snapshot).
- Original Author options before/after: every earlier option still present.
- Unpublished rows do not appear on the site: the read path returns the same 46 published recipes.
- No page image in the repo, Notion or `public/`: `git status` shows no new files besides plan files; `pnpm test:format` and `pnpm test` still green.

## Functional checks (for the developer to try by hand)
1. Read the first-name list from the scan before answering: names and counts look like your family's book.
2. Read the review table: titles, authors and sections match the pages; medium/low rows are the ones with real doubts.
3. After writes, open 3 imported recipes in Notion against the scan: amounts, units, method and author are right; `Published` is off.
4. `pnpm dev`, `/cookbook`: the imported recipes do not appear; the count of 46 is unchanged.
5. Tick `Published` on one imported recipe: it appears with "From <name>" and scales its ingredients; untick it to leave it as it was.

Approved: 2026-12-31

## Implementation log
- Not mine (changed before the step): none (working tree clean on `WEB-12-Family-cookbook-and-original-author`; `main` is 0 commits ahead).
- Progress (2026-12-31): scan copied to `source-recipes/juby-family-cookbook.pdf` (gitignored). Pass 1 done: 169 recipes found; pages rendered and transcribed in the scratchpad only (five parallel readers plus me for pages 5 to 10); owner gave full names for the 12 contributors (joint credits and the unnamed granola bar rule still to confirm). Transcripts spot-checked against page images (pp. 29, 63, 33 range: matches). Pass 2 review table shown to the owner; nothing written to Notion yet.
- Changes requested by the developer (2026-12-31): accepted the review table with all suggestions (166 of 169 rows; the 3 non-food rows skipped; joint credits take the first-named person; clashing titles renamed; spelling fixed in titles). Owner trusts the process for the proposals: no per-group approval stop; they review the unpublished rows in Notion after the import. Proposals are drafted and script-validated, then written in verified batches.
- Progress (2026-12-31, import done): 11 Original Author options added (24 in total, the 13 earlier ones intact); 161 new catalog ingredients (parents first; catalog 210 to 371); 166 recipes written unpublished (Published and Featured off, Date added 2026-12-31) with 1,379 ingredient lines in chunks of at most 20; the first 3 recipes were a proving batch re-fetched before the rest. Skipped by the owner: Homemade Play Dough, Smelly Clay Play Dough, Recipe For Happiness; the family-news page was not imported.
- Verify results: audit by direct Notion query (all rows, including unpublished) against the approved data: 212 recipes (46 existing, all unchanged, plus 166 new, each exactly once), 1,961 lines (582 existing plus 1,379 new), every new line matches on order, ingredient, quantity, max and unit, all new rows Published and Featured off with the approved author, types and tags; site read path still returns the same 46 published recipes; Original Author options 24; `pnpm test` green (52 component files, 311 tests, unit, lint, format, typecheck); the only files changed in the repo are this plan file and master-plan.md; the scan is only in the gitignored `source-recipes/`.
- Review findings and rounds: no repo code changed, so no step review or policy review; the drafts were produced by sub-agents from the page images and checked by `validate.cjs` (units, catalog match, tags, types, order, authors) before any write; transcripts spot-checked against pages 29, 63 and the page-11 transcript against its image.
- Disputes (finding, both sides, your ruling and date):
- Changes requested by the developer:
