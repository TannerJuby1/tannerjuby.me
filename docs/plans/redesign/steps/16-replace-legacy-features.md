# Step 16: Replace the legacy features
Requirements: R4, R16      Mechanical: no
Status: ✅ done   (always the same mark as this step in master-plan.md)

## What changes
- **Root slug redirects (decision 1).** The legacy URL set is closed: 58 slugs (46 recipes, 12 projects) in `docs/baseline/paths.txt` and `paths-extra.txt`, plus `/tanner-juby`. New rows never had a root URL, so they never need an entry.
  - `lib/legacy-redirects.json`: `{ "/<slug>": "/cookbook/<slug>" | "/portfolio/<slug>" }` for the 58, committed; `next.config.js` reads it into `redirects()` with `permanent: true` (308), and adds `/tanner-juby` → `/`. The existing `/blog` → `/portfolio` stays.
  - Served at the edge before any route: no Notion read, no soft-404 risk, nothing to refresh. A renamed title or `Slug` changes only the new URL; the old redirect keeps pointing at the old slug, so renaming a published recipe needs a one-line edit here (noted in the file).
  - `lib/legacy-redirects.test.ts`: the keys equal the baseline set exactly (58, no duplicates, none of `/`, `/cookbook`, `/portfolio`, `/resume`); every destination starts with `/cookbook/` or `/portfolio/` and ends in the same slug; `next.config.js` builds one permanent redirect per entry.
  - Data audit (lead, through the site's read path): every destination is a published row's real path.
  - Delete `app/[pageId]/` now (it cannot coexist with a root slug route, and it reads Notion per request for unknown slugs). Raw Notion-id URLs that it also accepted are not in the baseline and stop resolving (accepted).
- **Sitemap from the databases.** `lib/sitemap/sitemap.ts` (pure: `buildSitemapEntries`, `buildSitemapXml`, modelled on `lib/feed/feed.ts`): `/`, `/cookbook`, `/portfolio`, `/resume`, `/subscribe`, every published `/cookbook/<slug>` and `/portfolio/<slug>` with `lastmod` from `lastEditedTime`, host `https://tannerjuby.me`, rows without a slug skipped, XML-escaped. `app/sitemap.xml/route.ts` only wires `getRecipes()` and `getPortfolioItems()` (cached getters, tagged) to it; no `getSiteMap` crawl. Unit tests first.
- **Robots.** `app/robots.txt/route.ts`: drop the two legacy `Disallow` lines (`/api/get-tweet-ast/*`, `/api/search-notion`); disallow `/api/` instead; keep `Sitemap:` and the non-production `Disallow: /`; stop sending `immutable` on a `force-dynamic` route.
- **Metadata (decision 2).** `lib/metadata/metadata.ts` (pure `buildPageMetadata({ title, description, path, image })`): canonical `alternates`, Open Graph (`url`, `type`, `title`, `description`, `images`) and Twitter `summary_large_image`. Used by home, the cookbook and portfolio indexes, resume, subscribe, and every recipe and project page. The root layout's card changes from `summary` to `summary_large_image`.
  - Social image: a page with a Notion cover uses its stable `/media/page/<id>/<sig>` path as an absolute URL (via `metadataBase`); every other page uses one site image from `app/opengraph-image.tsx` (`ImageResponse`, 1200×630, the site name and tagline in the Topo Dark colours, no legacy font file, no Notion read, no personal photo). The legacy `app/api/social-image` and `lib/get-social-image-url.ts` are no longer used (deleted in step 17).
- **404, error, loading.**
  - `app/(site)/not-found.tsx` (new, Mantine, inside the site shell) and `app/(site)/[...missing]/page.tsx`, a catch-all that calls `notFound()`, so an unknown URL gets the site shell and a real `404` status; the root `app/not-found.tsx` becomes a small plain page with no legacy import (it only renders for errors outside the shell).
  - `app/error.tsx` and `app/global-error.tsx`: plain markup, no `components/ErrorPage`; `app/(site)/error.tsx` already uses `SiteError`.
  - Delete `app/loading.tsx` (a root Suspense boundary that made `notFound()` answer 200).
  - Component tests for the new 404 render inside `MantineProvider`.
- Unchanged on purpose: `lib/config.ts`, `lib/types.ts`, legacy CSS imports in `app/layout.tsx`, the legacy `lib/` and `components/` files (step 17 removes them).

## Policies that apply
From the curator:
- core: `tests-in-the-step` (`no-secret-leakage` has no secret to guard here)
- karpathy: `goal-driven-execution`, `think-before-coding`, `simplicity-first`, `surgical-changes`
- ponytail: `minimum-code`, `reuse-ladder` (reuse `lib/feed/feed.ts`'s shape, not a new abstraction)
- tdd: `tests-first`, `meaningful-assertions`
- react: `follow-existing-patterns`
- nextjs: `read-installed-docs-first`, `server-client-boundaries`, `internal-links`
- notion: `stable-urls`, `read-at-revalidation-not-per-visit` (the sitemap reads only the cached getters)
- mantine: `atomic-component-folders`, `mantine-first`, `style-props-then-scss-modules` (the new 404)
- Not applicable: security (no new endpoint or untrusted input).

## Verification
- `pnpm test` → typecheck, lint, format, unit and component suites pass; new suites listed in `test:unit`.
- Unit tests first: redirects (above), sitemap (counts and urls for fixture rows, lastmod, escaping, no unpublished row, no slugless row), metadata (canonical, og url, twitter card, image absolute), robots body.
- `pnpm build` → passes (Vercel's preview build counts if a local build hits the Notion 429).
- `pnpm parity <preview branch URL>` → 63 passed, 0 failed, and now each of the 58 content paths is a permanent redirect to a 200 (the output shows the target).
- `curl -sI <preview>/does-not-exist` → `HTTP/2 404`; `curl -sI <preview>/vegetable-lo-mein-for-two` → `308` with `location: /cookbook/vegetable-lo-mein-for-two`.
- `curl <preview>/sitemap.xml` → every published page (46 + 12 + 5 static = 63 urls) and none of the old root slugs.

## Functional checks (for the developer to try by hand)
1. Open an old recipe URL (`/pie-crust`) and an old project URL → each lands on its `/cookbook/…` or `/portfolio/…` page; the address bar changes.
2. Open `/tanner-juby` → the home page.
3. Open `/not-a-real-page` → the new 404 inside the site header and footer, in light and dark.
4. Open `/sitemap.xml` → new URLs only, on `tannerjuby.me`; spot-check three.
5. Paste a recipe URL and a project URL into a link-preview tool (or `view-source` for `og:image`, `og:title`, `canonical`) → the title, description and an image; a page with a cover shows its cover.
6. Unpublish a recipe in Notion (webhook or the manual route refreshes) → it leaves the sitemap and its page 404s.

Approved: 2026-12-30

## Implementation log
- Not mine (changed before the step): `docs/plans/redesign/discovery/open-questions.md` (developer's uncommitted edit; this step does not touch it).
- Branch `redesign/v2`; `main` is 0 commits ahead; the branch is 31 commits ahead of `main`; commit `db2b408` (step 15) is not pushed.
- Recon facts: a root `[slug]` and `[pageId]` cannot coexist (sorted-routes throws); `permanentRedirect` and `next.config` redirects both give 308; `loading.tsx` at the root made `notFound()` answer 200 (step 9); `next.config.js:2-10` already holds `/blog`; no proxy/middleware exists; the 58 content slugs match the baseline with no alias (`slug.test.ts`).
- Verify results: `pnpm test` exit 0 (typecheck, lint, format, 342 unit, 304 component). `pnpm build` NOT verified locally: Notion 429 while prerendering (after clearing a corrupt Turbopack cache); Vercel's preview build covers it. Dev server (port 3917): `/pie-crust` 308 to `/cookbook/pie-crust`, `/does-not-exist` 404, and og:image and twitter:image present on `/`, `/subscribe`, `/resume`, `/cookbook`, `/portfolio`, one recipe and one project page. Not verified: parity script and the sitemap against the preview, the 404 status in production, the cover-image case on a live page with a cover.
- Review findings and rounds: round 1: step review none (advisory: inline styling and copy in the plain error pages); nextjs (blocking) a page's own openGraph hid the site image, confirmed on a dev server, fixed test-first with a `/opengraph-image` fallback in `buildPageMetadata` and the root layout; tdd (blocking) three test files never seen failing, proven by breaking the code and restoring it; surgical (blocking) `open-questions.md` edit and error pages, disputed (developer's pre-existing edit; plan line 18). Round 2: all withdrawn. Reviewers: GPT-6 Luna.
- Disputes (finding, both sides, your ruling and date): none unresolved (see rounds).
- Changes requested by the developer:
