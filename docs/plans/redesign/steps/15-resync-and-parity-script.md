# Step 15: Re-sync and parity script
Requirements: R4      Mechanical: no
Status: ✅ done   (always the same mark as this step in master-plan.md)

## What changes
- **Parity script** (`scripts/parity/`, run as `pnpm parity <base-url>`):
  - `paths.ts` (pure): reads `docs/baseline/paths.txt` (59 paths) plus the four live paths missing from it, from a new `docs/baseline/paths-extra.txt` (`/mashed-cauliflower`, `/pesto-tortellini-zuppa-toscana`, `/sourdough-banana-bread`, `/sourdough-pumpkin-cinnamon-roll-focaccia`), 63 in all; `classify(result)` decides pass or fail from a status, a redirect target and the target's status.
  - `check.ts` (`node:test`-tested with a fake `fetch`): GET each path with `redirect: 'manual'`, follow at most one redirect, record status, permanence (301/308), target and body size. Pass = `200`, or a permanent redirect to a `200`. Anything else, a loop, a temporary redirect (302/307), an empty body or a non-listed host fails. Four requests at a time, a 15 s timeout, no retries that hide a failure.
  - `cli.ts`: prints one line per path and a summary, writes nothing, exits non-zero on any failure. Only `https:` (or `http://localhost`) bases are accepted; paths come from the two files, never from the base.
- **Re-sync** (a CMS data change, not repo code; done through the owner's Notion connector, per `discovery/migration-playbook.md`):
  1. Detect: for every migrated row, compare the old page's last edited time with the migration time and list the old pages edited since.
  2. Report: for each, a text diff of old page against the new row's page body and ingredient lines, shown to the developer in the conversation (nothing written yet).
  3. Apply only what the developer approves, row by row: delete and recreate that recipe's Recipe Ingredients lines and replace the page body; re-run the data audit (counts, relations, slugs) through the site's read path.
  - No write token enters the repo, `.env.example` or the scripts; the old tree is read, never edited.
- `package.json`: the `parity` script, and the new unit suite added to `test:unit`.
- `docs/plans/redesign/discovery/migration-playbook.md`: record what the re-sync found and changed.
- Unchanged on purpose: the site routes, the sitemap, the legacy code (steps 16 and 17).

## Policies that apply
From the curator:
- core: `tests-in-the-step`, `no-secret-leakage`
- karpathy: `goal-driven-execution`, `simplicity-first`, `think-before-coding`
- ponytail: `minimum-code`, `reuse-ladder` (its one-check yields to tdd)
- tdd: `tests-first`, `meaningful-assertions`
- security: `validate-at-boundaries` (the base URL and network responses)
- notion: `migrate-content-expand-then-contract` (the re-sync is reviewed and approved row by row; the old tree is never edited)
- Not applicable: react, nextjs, mantine (no UI or Next.js APIs); the other notion policies (the re-sync uses the owner's connector, not site code).

## Verification
- `pnpm test` → typecheck, lint, format, unit and component suites pass, including the new suite listed in `test:unit`.
- Unit tests: 63 distinct paths load (59 + 4, no duplicates, each starting with `/`); `classify` passes 200, 301 → 200 and 308 → 200, and fails 404, 500, 302, 307, a redirect loop, a redirect to another host, an empty body and a timeout; the CLI refuses a non-https base.
- `pnpm parity https://tannerjuby-me-git-redesign-v2-tanner-jubys-projects.vercel.app` → prints 63 lines and a summary. Today the legacy root slugs answer 200 on the preview, so this is the baseline step 16 must keep green.
- Data audit through the site's read path after the re-sync → still 46 recipes and 12 projects, every recipe's lines resolve to an ingredient, no duplicate or empty slug, the four extra paths still map to a recipe.

## Functional checks (for the developer to try by hand)
1. Run `pnpm parity <preview-url>` → 63 results and a pass count; open two failing paths, if any, in a browser and confirm they really fail.
2. Run it against a path that does not exist (add a temporary line to a copy of the list) → it reports a failure and exits non-zero (`echo $?` prints 1).
3. Read the re-sync report → every listed difference is a real edit you made to the old page, with nothing missing that you remember changing.
4. After the re-sync, open three edited recipes on the preview cookbook → the new text shows (after the webhook or the manual route refreshes it).
5. Open `/cookbook` → still 46 recipes, no empty cards.

Approved: 2026-12-30

## Implementation log
- Not mine (changed before the step): `docs/plans/redesign/discovery/open-questions.md` (developer's uncommitted edit; step 15 does not touch it).
- Branch `redesign/v2`, `main` 0 commits ahead; the branch is 30 commits ahead of `main`.
- Recon facts: no parity script, no old-versus-new diff and no writer exist in the repo; `scripts/content-migration/` holds only pure parsers and plan builders (`parseRecipePage`, `parseResume`), tested; the playbook says the writer ran in the owner's connector; `lib/notion/slug.test.ts:41-46` holds the four extra paths and reads `docs/baseline/paths.txt`; the site token is read-only.
- Verify results: `pnpm test` exit 0 (typecheck, lint, format, 330 unit, 293 component). `pnpm parity <preview branch URL>` → 63 passed, 0 failed of 63 (baseline for steps 16 and 17). Re-sync: all 58 old pages edited before the migration (newest 2026-12-26, rows created 2026-12-28 23:25Z), nothing to re-sync, no CMS write made; site rows count 58 and 63 paths pass.
- Review findings and rounds: round 1: step review none; security (blocking) second redirect not origin-checked and 127.0.0.1/[::1] rejected; both disputed by the implementer (second hop never fetched and fails in classify, proved by a new test; the plan allows only https and http://localhost); round 2: both withdrawn by the reviewer. Reviewers: GPT-6 Luna.
- Disputes (finding, both sides, your ruling and date): none unresolved (see rounds).
- Changes requested by the developer:
