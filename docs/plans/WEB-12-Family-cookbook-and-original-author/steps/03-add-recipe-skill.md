# Step 3: add-recipe skill: Original Author and batch mode
Requirements: R5      Mechanical: no
Status: ✅

## What changes
- `.opencode/skills/add-recipe/SKILL.md` (project-owned, no site code):
  - **Original Author** is now a single-select that exists: step 2 reads the live options; the author goes in as an option name; a new author needs a new option, added only with the owner's yes. Notion's `ALTER COLUMN ... SET SELECT(...)` drops options you omit, so the skill must re-send every current option plus the new one (verified in the proving run; if creating a page with a new value adds the option by itself, the skill says that instead). Rule table row 49 updated: link = site or author named; contributor with the full name from the owner's table; "Mama Juby" = Tracie Juby; no source = Tanner Juby; unknown = empty and ask. Rule at line 19 and the schema step (line 36) no longer offer a text property.
  - New section **Batch: a scanned cookbook** (replaces the one-line mention at 81): files live in gitignored `source-recipes/`, pages are rendered to the scratchpad only; pass 1 lists every contributor first name seen and stops so the owner gives full names in one round (a name they do not know stays first-name only; "Grandma" maps to "Grandma Juby" only if the owner says so); pass 2 builds the review table (name, author, section, page, confidence high/medium/low, doubt noted); the owner corrects or skips medium and low rows; unreadable pages are listed and skipped, never guessed; writes only approved rows, in verified batches (re-read each batch before the next), idempotent by the duplicate check (title or source link) so a retry skips what exists; new rows stay unpublished; page images never stored or published.
  - Duplicate rule stated once for single and batch runs.
- `.opencode/commands/add-recipe.md`: mention batch (a folder or a scanned PDF path) in the argument line.
- `.gitignore`: add `/source-recipes/` (beside `source-photos`).
- No application code, so no unit tests; the proof is the three runs below.

## Policies that apply
Curator: core/no-secret-leakage; karpathy/goal-driven-execution; notion/read-only-site-token. Added by the controller (judged relevant, reviewers to confirm): karpathy/surgical-changes, simplicity-first; notion/public-content-privacy (scans and names of family members), notion/migrate-content-expand-then-contract (select-option change and the later tag removal). Not applicable: ponytail, tdd, react, security, nextjs, mantine (no application code; the proof is the runs).

## Verification
- `git diff` shows only the three files above plus plan files; `pnpm test:format` and `pnpm test` still green.
- **Proving runs** (owner approves each proposal; rows carry the name prefix `ZZ Test` and `Published` off): (1) a link the owner picks, (2) a file (a text recipe I write to the scratchpad), (3) pasted text. Each proposal shows Original Author with how it was decided; one run adds a new author option and the existing options survive (re-read the options before and after); one run re-submits the same source and is reported as a duplicate, not created.
- After each run: re-read the row (properties, body, line count, orders 1..n). Clean-up: the owner deletes the three `ZZ Test` rows (and any catalog entries the runs added, listed in the report) in Notion, or approves trashing them through the connector; the test author option is removed with the owner's yes.
- Batch mode is exercised on the real scan in step 5; here it is read-checked by the reviewers against R5 and the intent.

## Functional checks (for the developer to try by hand)
1. Read `SKILL.md` top to bottom: no mention of a text Original Author, the batch section matches what you agreed (first names, then last names in one round, review table with confidence, unpublished).
2. Run `/add-recipe` with a link: the proposal shows author, ingredient lines and method; answering no writes nothing.
3. Approve it: a `ZZ Test` recipe exists in Notion, unpublished, with ingredient lines; it does not appear on the site.
4. Run the same link again: reported as a duplicate.
5. The Original Author options in Notion are intact after a new author is added.

Approved: 2026-12-30

## Implementation log
- Not mine (changed before the step): none (working tree clean).
- Verify results: `pnpm test:format` clean; `pnpm test` was green after the file edits (the later skill edits are text only). Proving runs, all owner-approved, written unpublished and re-read in Notion: run 1 link (ZZ Test: Guacamole, author Elise Bauer, 11 lines, orders 1..11, new catalog row Serrano pepper); run 2 file (ZZ Test: Lemon Butter Noodles, author Tanner Juby, 9 lines, new catalog row Lemon zest, second option added and the first survived the re-send); run 3 pasted text (ZZ Test: Cheesy Garlic Toast, author left empty because only a first name was given, 4 lines, new catalog row Bread). Duplicate detection shown through `notion-search` by name and by source URL (the re-submit write was not repeated). Findings from the runs added to the skill: a page with a non-option select value is rejected so the option is added first; Notion's shared query allowance ran out (about 1 hour), so duplicate checks and read-backs use `notion-search` and `notion-fetch`; a failed-looking write is re-checked before retrying (search lag nearly caused a duplicate).
- Review findings and rounds: round 1 (GPT-6 Luna): step reviewer one advisory (the query-allowance paragraph is beyond the plan's list; kept, it comes from the runs); policy reviewer (core, karpathy, notion) one blocking on `notion/migrate-content-expand-then-contract` (option change), fixed with one sentence (the skill only adds options, never removes or renames), round 2 withdrawn; one non-blocking on `notion/public-content-privacy` (first names in the private review table): accepted, they stay in the proposal and are never published.
- Disputes (finding, both sides, your ruling and date):
- Changes requested by the developer:
- Clean-up (owner-approved 2026-12-30): trashed the 3 `ZZ Test` recipes, their 24 ingredient lines and the 3 catalog rows the runs added (Serrano pepper, Lemon zest, Bread) through the connector (restorable from Notion's trash); removed the "Elise Bauer" option; "Tanner Juby" kept for step 4. Search then found none of them.
