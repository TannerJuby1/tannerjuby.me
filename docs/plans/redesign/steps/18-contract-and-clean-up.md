# Step 18: Contract and clean-up
Requirements: R15      Mechanical: yes
Status: ✅ done   (always the same mark as this step in master-plan.md)

Skipped by developer: step planning (the developer said "do 18 and let's wrap this up"). Review runs against this thin plan, so it can only catch what the master plan stated.

## What changes
- Repo (one commit):
  - delete `scripts/content-migration/` and its entries in `test:unit`
  - delete `discovery/open-questions.md` and fix every reference to it (`discovery/README.md`, `decision-log.md`, `spec.md`, `design.md`)
  - delete the local, git-ignored baseline screenshots (`docs/baseline/screenshots/`); keep `paths.txt`, `paths-extra.txt` (used by the parity script and `slug.test.ts`) and `sitemap.live.xml`
  - `AGENTS.md`: drop the legacy-site lines and the "delete after cutover" line; update the project map to the live structure
  - `readme.md`: replace the upstream starter README with a short project README
  - remove unused files the import scan proves unused
- Notion (owner's connector; each action is shown first and runs only on the owner's go): drop the `Legacy ID` columns from Recipes, Portfolio Items and Resume Entries; the owner retires the old public Notion tree after confirming production.

## Policies that apply
All enabled packs: karpathy, ponytail, tdd, react, security, nextjs, notion, mantine (core always on). Look first at `surgical-changes` (delete only what is listed) and notion `migrate-content-expand-then-contract` (the contract phase).

## Verification
- `pnpm test` → passes without the deleted tests.
- `git grep -n "content-migration\|open-questions\|Legacy ID"` over code, `AGENTS.md`, `readme.md` and `package.json` → no match (history in step logs and discovery notes is fine).
- `pnpm parity https://tannerjuby.me` → 63 passed, 0 failed.
- Production still serves a recipe and a project after the `Legacy ID` columns are dropped (no code reads them).

## Functional checks (for the developer to try by hand)
1. Open `readme.md` on GitHub → describes this site, not the starter kit.
2. Open `tannerjuby.me/cookbook` and a recipe → unchanged after the columns are dropped.
3. Open the old public Notion page after retiring it → no longer public (your action).

Approved: 2026-12-30

## Implementation log
- Not mine (changed before the step): none; the tree was clean after fast-forwarding `redesign/v2` to `origin/main` (`831b899`) and deleting the local `docs/clear-open-questions` branch.
- Branch `redesign/v2`, equal to `main`. Recon facts: no code reads `Legacy ID`; `docs/baseline/screenshots/` is git-ignored (local only); `docs/baseline` holds 3 tracked files.
- Verify results (repo part): `pnpm test` exit 0 (typecheck, lint, format, 307 unit, 304 component); `git grep` for `content-migration|open-questions|Legacy ID` over AGENTS.md, readme.md, package.json, app, components, lib, scripts, styles: no match; `docs/baseline` holds the three tracked files. Deleted: `scripts/content-migration/` (10 files), `discovery/open-questions.md`, `docs/baseline/screenshots/` (8 PNGs, 25 MB, git-ignored). Notion (done 2026-12-30 on the owner's go, through the connector): first, the 26 sanitized photos in `source-photos/web/` (checked: no EXIF, XMP, IPTC or ICC; 5.5 MB) were uploaded to a new private page "Photo reserve (hero image candidates)" under "Personal Website" (26 image blocks verified), so the photos not used as hero images survive the retirement of the old tree; the raw originals stay only in the gitignored `source-photos/originals/`. Then `Legacy ID` was dropped from Recipes, Portfolio Items and Recipe Ingredients, and `Legacy key` from Ingredients (each verified gone). Afterwards production: `pnpm parity https://tannerjuby.me` 63 passed, 0 failed; `/cookbook` lists 46 recipes, a recipe still shows its ingredients. Not done and the owner's: retiring the old public Notion tree ("Tanner Juby" and everything under it), after the owner is sure production is fine. Site Settings keeps 3 hero images; the other 23 photos are in the reserve (which 3 are in use was not mapped).
- Review findings and rounds: step review (GPT-6 Luna) none blocking; advisory: `.env.example` unchanged here (its legacy variables were already removed in step 17), and the Notion actions cannot be confirmed from the diff.
- Disputes (finding, both sides, your ruling and date): none.
- Changes requested by the developer:
