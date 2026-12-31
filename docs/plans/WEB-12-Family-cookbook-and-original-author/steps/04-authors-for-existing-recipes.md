# Step 4: Authors for the existing 46, then remove "Mama Juby"
Requirements: R4      Mechanical: no
Status: ✅

## What changes
No application code. Live Notion data only, in this order, each write after the owner's yes:
1. **Read** (no Notion writes): the 46 recipes' name, tags, `Source URL` and current `Original Author`, read through the site's own read path (`lib/notion` getters, run once from a throwaway script in the scratchpad with the read-only token already in `.env.local`; nothing is printed or committed). This avoids Notion's shared query allowance, which is exhausted for about the next 30 minutes. For a recipe with no `Source URL`, `notion-fetch` its body and look for an old "Inspiration" bookmark or a credit line.
2. **Author table** (shown to the owner, nothing written): recipe, link host, proposed author, status **clear / ambiguous / none**.
   - A link: the site or author it names, using the site name from the domain (for example "Serious Eats"); a person's name only when the page itself bylines one (`webfetch` the page's JSON-LD author, once per distinct host, not per recipe).
   - No link and no credit in the body: **Tanner Juby** (status none).
   - Tagged "Mama Juby": **Tracie Juby**.
   - Ambiguous (several people, a dead link, a site with no clear name, a conflict between the link and the tag): left blank until the owner decides.
3. **Write authors** after the owner approves the table (corrections applied): add the new select options first, re-sending all current options plus the new ones and re-reading them; then `notion-update-page` each recipe's `Original Author`; skip a row that already has the same value (idempotent). Rows only get the property changed; nothing else on a page is touched.
4. **Remove "Mama Juby"** only after the owner has seen the authors written: take the tag off the 3 recipes (their other tags stay), then remove the option from `Tags` (re-sending every other option), in one confirmed step.
5. **Audit** through the site's read path: 46 recipes, the author counts match the approved table, no recipe lost another tag, `Mama Juby` is in no recipe and not in the option list, `Published` unchanged on every row.

Repo changes: this plan file and `master-plan.md` only. (`Mama Juby` remains in test fixtures only: `RecipeCard.test.tsx`; left as is, they are sample data.)

## Policies that apply
Curator: karpathy/goal-driven-execution; notion/migrate-content-expand-then-contract (authors first, tag removal last, audit for lost tags and unchanged `Published`); notion/read-only-site-token (the token is used for reads only; every write goes through the owner's connector). Added by the controller: core/no-secret-leakage (the throwaway read script prints no token), notion/public-content-privacy (author names appear on a public site: the owner approves the table first), notion/schema-tolerant-reads and structure-content-for-the-features (select options, tag option list). Not applicable: ponytail, tdd, react, security, nextjs, mantine (no application code).

## Verification
- After step 3: re-read with the site read path: every recipe's `originalAuthor` equals the approved table; counts per author printed (no names of private data beyond the table).
- After step 4: no `Mama Juby` in any recipe's tags or in the `Tags` option list; every other tag option still present (compare the option list before and after); tag counts per recipe equal before minus the 3 removed.
- `pnpm test` still green (nothing in the repo changed).
- With `pnpm dev`: `/cookbook` shows the Author filter with the approved authors and counts; picking one filters the grid; a recipe page shows "From <author>"; the Tags picker no longer lists "Mama Juby".

## Functional checks (for the developer to try by hand)
1. Read the author table before approving: sites and people look right; ambiguous rows listed with a reason.
2. After writes, open 3 recipes in Notion: Original Author set, other fields untouched, still `Published` as before.
3. `pnpm dev`, `/cookbook`: Author filter present with counts; pick "Tracie Juby": the three recipes appear; the shared URL works.
4. A recipe page shows "From <name>" beside Total time and Source.
5. The Tags picker and the type/tag chips have no "Mama Juby".

Approved: 2026-12-30

## Implementation log
- Not mine (changed before the step): none (working tree clean).
- Progress (2026-12-31): item 1 done (read 46 recipes through `fetchRecipes` + `fetchPageBody`, no Notion writes; none had an Original Author yet; 3 tagged Mama Juby). Item 2 author table shown to the owner; waiting for corrections and approval before any write.
- Progress (2026-12-31, later): owner approved the author table (bylines read from each source page's JSON-LD/meta; brand, editor and first-name-only bylines left blank; no link means Tanner Juby; owner answered the six ambiguous rows). Item 3 done: 13 select options (Tanner Juby kept), 32 recipes written with `notion-update-page`, no errors. Audit through the read path: 46 recipes, 32 with an author, 14 blank, tags/titles/Source URL unchanged on every row. Item 4 (remove "Mama Juby") NOT done: waits for the owner to see the authors and confirm.
- Progress (2026-12-31, final): owner confirmed. "Mama Juby" taken off the 3 recipes (Mashed Cauliflower now has no tags; Enchiladas and Noodle Soup keep Chicken), option removed from `Tags` by re-sending the other 15 options (option colours were not readable, so they may have reset to default; the site does not use them). Audit via read path: 46 published recipes (count unchanged), `Mama Juby` on 0, no other tag/author/title change on any row.
- Verify results: `pnpm test` green (52 component files, 311 tests, unit, lint, format, typecheck). No repo code changed, so step review and policy review had nothing to review; the implementer agent was not used (work was Notion writes done in the main session after owner approval of each stage).
- Not run: browser check of `/cookbook` (left to the owner's functional checks).
- Verify results (earlier note, superseded by the line above):
- Review findings and rounds:
- Disputes (finding, both sides, your ruling and date):
- Changes requested by the developer:
