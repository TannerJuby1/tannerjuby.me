# Step 17: Cutover and legacy removal
Requirements: R4, R15, R16      Mechanical: no
Status: ✅ done   (always the same mark as this step in master-plan.md)

This step has two parts. **Part A** is repo work: one commit. **Part B** is the production runbook; every action in it needs your explicit go, and its results are recorded in this file in a follow-up docs commit.

## What changes (Part A: the commit)
- **Guard test first** (`lib/legacy-removed.test.ts`, in `test:unit`): scans `app/`, `components/`, `lib/`, `scripts/` and the config files and fails if any source imports `notion-client`, `react-notion-x`, `notion-utils`, `notion-types`, `react-tweet`, `lib/notion-api` or a deleted module, or if `package.json` lists them. It fails now and passes at the end.
- **Delete (list A of the recon, nothing else imports them):**
  - components: `NotionPage`, `NotionPageRoute`, `NotionPageHeader`, `Footer`, `PageAside`, `PageActions`, `PageSocial` (+ css), `GitHubShareButton`, `Page404`, `ErrorPage`, `Loading`, `LoadingIcon`, `styles.module.css`
  - libs: `notion`, `notion-api`, `get-site-map`, `resolve-notion-page`, `get-page-data`, `map-page-url`, `get-canonical-page-id`, `page-metadata`, `get-social-image-url`, `map-image-url`, `search-notion`, `preview-images`, `get-tweets`, `get-page-tweet`, `oembed`, `acl`, `db`, `use-dark-mode`, `bootstrap-client`, `merge-navigation-record-maps` (+ test and its `test:unit` entry), `icons/*`, `fonts/inter-semibold.ts`, `types.ts`
  - routes: `app/api/search-notion`, `app/api/social-image`; styles: `styles/notion.css`, `styles/prism-theme.css`
  - `getPagePath` in `lib/notion/slug.ts` and its test cases (no live caller); comments there that name `notion-utils`
- **Edit first (list B):**
  - `lib/config.ts`: drop the `notion-utils` import, the `rootNotionPageId` throw and every legacy export; keep `name`, `author`, `description`, `domain`, `host`, `github`, `linkedin`, `twitter`, `notionDataSources`, `isDev`, Fathom and PostHog values.
  - `lib/site-config.ts`: only the fields still read. `site.config.ts`: remove `rootNotionPageId`, `rootNotionSpaceId`, `defaultPage*`, `isPreviewImageSupportEnabled`, `isRedisEnabled`, `pageUrlOverrides`, `navigationStyle`, `navigationLinks`; keep identity fields and the seven data source ids.
  - `app/providers.tsx`: drop `bootstrap`. `app/layout.tsx`: drop the katex, prism, react-notion-x, `notion.css` and `prism-theme.css` imports; keep `styles/global.css` unchanged.
  - `next.config.js`: remove tweet-only `remotePatterns`; keep any host that a live `next/image` still uses (grep first).
  - `package.json`: remove `notion-client`, `react-notion-x`, `notion-utils`, `notion-types`, `react-tweet`, `react-body-classname` (+ types), `react-use`, `classnames`, `expiry-map`, `p-map`, `p-memoize`, `ky`, `lqip-modern`, `@keyvhq/core`, `@keyvhq/redis`, `katex`, `prismjs` (+ types) and the `deps:*` scripts, each only if the import scan shows no live importer; lockfile regenerated with `pnpm remove` / `pnpm install`; `pnpm-workspace.yaml` `minimumReleaseAgeExclude` entries removed. **Kept:** `sharp` (Next image optimisation and the topo scripts), `rss`, `@notionhq/client`, Mantine, `next-themes`, Fathom, PostHog, Vercel analytics.
  - `.env.example`: drop `NOTION_API_BASE_URL`, `TWITTER_ACCESS_TOKEN` and `REDIS_*`.
- Not in this step (step 18): `AGENTS.md`, `readme.md`, `scripts/content-migration/`, `Legacy ID` columns, baseline screenshots.

## Part B: production runbook (each line needs your go; I never merge, deploy or change Vercel or Notion settings on my own)
1. **Push** `redesign/v2` (steps 15 to 17). Vercel builds the preview; read its build time and any 429 in the log.
2. **Preview checks:** `pnpm parity <branch URL>` (63 pass, the 58 content paths now permanent redirects), `/sitemap.xml`, a missing page answers 404, og tags on a recipe, a project and the home page.
3. **Re-sync check again** (old pages edited since 2026-12-28 23:25Z?). If any: report, apply what you approve, then continue.
4. **Settings (you, in the dashboards):** GitHub Actions secret `NOTION_TOKEN`; Vercel Production env `NOTION_TOKEN` and `REVALIDATE_SECRET` (a new random value, not the one used in previews); leave `NOTION_WEBHOOK_SECRET` unset for Production; scope the preview's webhook secret to Preview only.
5. **Pull request** to `main`; the CI run (`pnpm test` and `pnpm build`) must pass. **Merge** only on your explicit "merge"; Vercel then deploys production.
6. **Rollback if production misbehaves:** in Vercel, promote the previous production deployment (Deployments → the last good one → Promote or Instant Rollback; check in the dashboard that your plan offers it); then fix forward on the branch. The code rollback is `git revert` of the merge commit. Nothing in Notion changes at cutover, so data needs no rollback.
7. **Production checks:** `pnpm parity https://tannerjuby.me` (63 pass); `curl -i -X POST https://tannerjuby.me/api/revalidate` → 401, with the bearer → 200; `/feed`, `/sitemap.xml`, `/robots.txt` answer on the new domain.
8. **Production webhook:** create a second subscription for `https://tannerjuby.me/api/revalidate/notion`; read the token from the Production log (secret unset), verify in Notion, set `NOTION_WEBHOOK_SECRET` for Production, redeploy; then a test recipe added and deleted (through your Notion connector, with your go) appears on `tannerjuby.me/cookbook` within about a minute.
9. **Clean up:** delete the preview webhook subscription; decide Vercel Authentication on previews (turn it back on if you want previews private); delete the stale test line in the log notes.
10. **Record** the results (build times, parity output counts, what you decided) under `## Implementation log` and commit them as `Step 17: record the production cutover`.

## Policies that apply
From the curator:
- Part A
  - core: `tests-in-the-step` (the guard test covers imports, deleted modules and dependencies)
  - karpathy: `surgical-changes`, `goal-driven-execution` (delete only the listed legacy surface)
  - tdd: `tests-first`, `meaningful-assertions`
  - react: `follow-existing-patterns`
  - nextjs: `read-installed-docs-first` (`next.config.js` changes), `internal-links`
- Part B
  - core: `no-secret-leakage` (tokens, production logs, the recorded results)
  - nextjs: `secrets-stay-on-the-server` (`NOTION_TOKEN`, `REVALIDATE_SECRET`)
  - notion: `read-only-site-token` (the token's scope, the webhook setup)
- Not applicable: ponytail, security, mantine (no UI is added or restyled), and the other notion policies.

## Verification
- `pnpm test` → typecheck, lint, format, unit and component suites pass, including the new guard test and without the deleted modules' tests.
- `grep -rn "notion-client\|react-notion-x\|notion-utils\|notion-types" app components lib scripts *.ts *.js package.json` → no match (comments about history in `docs/` are fine).
- `pnpm build` (Vercel preview, or local if Notion does not rate limit) → passes; build time compared with the baseline of 7.7 min (3.7 compile + 4.0 for 69 pages, `steps/01`), recorded as measured, not claimed.
- Parts B 2 and 7: `pnpm parity` on the preview and on production → 63 passed, 0 failed.
- Bundle: the install footprint (`pnpm install` removed N packages) and `.next` size are recorded.

## Functional checks (for the developer to try by hand)
1. Open the home page, `/resume`, `/portfolio`, a project, `/cookbook`, a recipe, `/subscribe` on the preview in light and dark and on a phone width → nothing looks different from before the deletion; no console errors.
2. Toggle cook mode and a scale on a recipe; open a recipe with a cover → covers and ingredients work as before.
3. Open an old URL (`/pie-crust`), `/tanner-juby`, `/not-a-page` → redirect, home, new 404.
4. After the merge: open `https://tannerjuby.me/`, a recipe, `/feed` → the new site; check the same on a phone off Wi-Fi.
5. Add a recipe in Notion → it shows on `tannerjuby.me/cookbook` within about a minute without a deploy.
6. In Fathom/PostHog (if configured) confirm a visit appears.

Approved: 2026-12-30

## Implementation log
- Not mine (changed before the step): `docs/plans/redesign/discovery/open-questions.md` (developer's uncommitted edit; its "Free-plan webhooks" line is stale and can be updated with the production result if you say so).
- Branch `redesign/v2`; `main` is 0 commits ahead; the branch is 32 commits ahead of `main`; steps 15 and 16 (`db2b408`, `fa9407f`) are not pushed.
- Recon facts: nothing outside the legacy set imports list A; `lib/config.ts` and `lib/types.ts` still pull in `notion-utils` and `notion-types`; `app/layout.tsx` imports five legacy CSS files; `main` auto-deploys on Vercel Hobby; the repo has no rollback note and no `vercel.json`; the 7.7 min baseline is 3.7 + 4.0 min from `steps/01`.
- Verify results (Part A): `pnpm test` exit 0 (typecheck, lint, format, 349 unit, 304 component); `pnpm install --frozen-lockfile` clean; 48 files deleted, 19 packages removed (96 fewer in the lockfile). Guard test failed first (6 of 7), then passed. Dev server (port 3918): `/`, `/resume`, `/portfolio`, `/cookbook`, `/subscribe` 200, `/pie-crust` 308, `/nope` 404, no errors in the log. `pnpm build` NOT verified locally (Notion 429 after clearing a corrupt Turbopack cache); the build time against the 3.7 + 4.0 min baseline is read from the Vercel preview in Part B. Part B: see the next line.
- Part B results (2026-12-30): preview (`redesign/v2` at `4e65a06`) built in 38 s with Vercel's build cache, not comparable with the 7.7 min cold-build baseline (3.7 + 4.0 min), so no speed claim is made; `pnpm parity <preview>` 63 passed, 0 failed (58 content paths are 308 to a 200); sitemap 63 URLs and none an old root slug; a missing page answers 404; og:image, twitter card and canonical present on the home page, a recipe and a project; `/feed` 200; the old `/api/search-notion` and `/api/social-image` answer 404. Re-sync check re-run: all 58 old pages last edited before the migration, nothing to re-sync. Settings done by the owner: GitHub `NOTION_TOKEN` secret, Vercel Production `NOTION_TOKEN` and a new `REVALIDATE_SECRET`. Merged as PR #3 (`832df8a`, a merge commit) on the owner's "merge" while GitHub Actions had an incident (runs queued, never started), so the clean-machine CI run did not happen; `main` is now protected (pull request required, no force push or deletion, admins exempt, status checks not yet required). Production: `pnpm parity https://tannerjuby.me` 63 passed, 0 failed; manual route 401 without the bearer; sitemap 63 URLs; `robots.txt` allows `/` and disallows `/api/`; `/feed` 200; canonical and og:image on `tannerjuby.me`; `www` answers 307 and `http` 308 to `https://tannerjuby.me`. Production webhook: the preview subscription was deleted (it could not be repointed), a new subscription for `https://tannerjuby.me/api/revalidate/notion` was created and verified, `NOTION_WEBHOOK_SECRET` set for Production only; a test recipe added through the connector appeared on `/cookbook` in about a minute and, once deleted, was gone from the page and the index in about 75 s. Test recipe is in Notion's Trash.
- Follow-ups for the owner: fix or wait out GitHub Actions, then require the `Test Node.js 24` check on `main`; decide Vercel Authentication on previews; make the `www` redirect permanent if wanted; the 'Free-plan webhooks' line in `discovery/open-questions.md` is stale (the owner's uncommitted edit lives in that file).
- Review findings and rounds: round 1: step review claimed lib/config.ts and .env.example were unchanged (wrong: 177 and 16 lines removed; rechecked), advisory `port` export (now private); policy review (core, blocking) said the guard regex misses `import 'x'` and `import('x')` (wrong, proved by a test) and fairly asked for `.env.example` and data-source-id checks (added and proven); the nextjs and pack reads could not be done by the reviewer (files not found), so `next.config.js` remotePatterns was checked by the implementer against the installed docs instead. Decision kept: unsplash, Notion and S3 hosts stay in remotePatterns; only the two twimg hosts were removed. Reviewers: GPT-6 Luna.
- Disputes (finding, both sides, your ruling and date): none unresolved (see rounds).
- Changes requested by the developer:
