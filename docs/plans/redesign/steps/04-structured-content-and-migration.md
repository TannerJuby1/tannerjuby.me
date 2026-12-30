# Step 4: Structured content model and migration
Requirements: R3, R9, R13      Mechanical: no
Status: ✅ done   (always the same mark as this step in master-plan.md)

Retrospective record.

## What changes
- Notion: databases Recipes, Ingredients (catalog), Recipe Ingredients (join), Portfolio Items, Resume Entries, Skill Groups; Site Settings extended; section pages Cookbook, Portfolio, Resume; Featured as a checkbox.
- `scripts/content-migration/`: ingredient and recipe and resume parsers, catalog rules, plan builder (typed, tested).

## Policies that apply
notion (structure-content-for-the-features, migrate-content-expand-then-contract, stable-urls), tdd, karpathy.

## Verification
- Audit through the site's read path: 46 recipes, 210 ingredients, 582 lines, 12 portfolio items, 4 resume entries, 6 skill groups; every line has exactly one recipe and one ingredient; no duplicate keys; slugs equal the live set.
- `pnpm test` → all suites pass.

## Functional checks (for the developer to try by hand)
1. In Notion open Ingredients > Salt → lists the recipes that use it (34).
2. Open a recipe in Recipe Ingredients → quantities, units, variants and notes read correctly.

Approved: retrospective; owner directed the model (many-to-many), the variant rule, and several merges (table salt, bouillon).

## Implementation log
- Commits: `e29e4e4`, `980229c`, `91a668e`, `a8cca2e`, `3e53376`, `13fa608`, `a0bfcaf`.
- Writes went through the owner's Notion connector (the site connection is read-only), driven by a local helper server; the old pages were never modified.
- Open: the writer is create-only; re-sync before cutover (step 14).
