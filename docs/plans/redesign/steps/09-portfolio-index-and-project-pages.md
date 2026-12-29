# Step 9: Portfolio index and project pages
Requirements: R7, R3      Mechanical: no
Status: ✅ done   (always the same mark as this step in master-plan.md)

## What changes
Goal: a visitor can browse, search and filter the portfolio and open any project, all built from the Portfolio Items database and the page-body renderer from step 8. Legacy pages stay untouched until step 14.

**Facts (checked 2026-12-29):** 12 Portfolio Items, all published; 9 are "My Projects" and 3 are "Interesting Reads"; 46 distinct tags (Architecture 7, API 7, React 8, Ruby on Rails 6, Typescript 6, PostgreSQL 5, Storybook 4 are the most used); 3 are featured; 9 have a `Project URL`; none has a `Summary` yet. Reading rows already hides `Published` off (`queries.ts` `isPublished`).

**The routing problem and the decision to make.** Live project URLs are at the site root (`/atomic-components`) and the legacy catch-all `app/[pageId]` serves them. Next does not allow `app/(site)/[slug]` beside it: the installed router throws "You cannot use different slug names for the same dynamic path" (`sorted-routes.js:128`), and a root-level `rewrites()` fallback cannot reach a new route because dynamic routes match first. So until cutover the new project pages cannot live at their final root URLs without touching legacy code.

**Decision (developer, 2026-12-29): a nested route tree, and it is permanent.** Project pages live at `/portfolio/<slug>`, the index at `/portfolio`. This is the final structure, not a preview.
- The old root URLs (`/atomic-components`) keep working untouched through the legacy route until cutover, so no published URL breaks now.
- `getProjectPath(slug)` (in `lib/notion/slug.ts` next to `getPagePath`) returns `/portfolio/<slug>`; the index cards and the home page's featured cards use it. It does not change at cutover.
- At cutover (step 14) the legacy catch-all is replaced by one small root route that looks the slug up and answers with a permanent redirect to the nested URL (`/atomic-components` to `/portfolio/atomic-components`), so every previously published URL still resolves (`stable-urls`). The same pattern would serve recipes under `/cookbook/<slug>`, which step 11 and 12 confirm. Step 14's line in `master-plan.md` gets this note; `design.md`'s "slugs are unchanged" means the slug segment is unchanged, not that the path stays at the root.
- The index `/portfolio` is a static route, so it replaces the legacy `/portfolio` page now (as the redesign intends). The existing `/blog` to `/portfolio` redirect stays.

1. **Pure logic** (`lib/portfolio/`, `node:test`):
   - `filterItems(items, { q, types, tags })`: case-insensitive text match over title, summary, project, timeline and tags; types match any selected type; tags match ALL selected tags (narrowing); empty filters return everything in the original order.
   - `readFilters(searchParams)` / `writeFilters(filters)`: `?q=react&type=My%20Projects&tag=React&tag=Vite`, unknown or malformed values ignored, round-trips.
   - `tagCounts(items)`: tags sorted by count then name, for the filter control.
   - `findProject(items, slug)`: returns the item or `undefined` (an unpublished or unknown slug is a 404).
2. **Index** (`app/(site)/portfolio/page.tsx`, server): reads `getPortfolioItems()`, passes plain props to `components/modules/portfolio/PortfolioIndex/` (client, because it holds filter state). Controls: search box, type chips (one per type), a searchable multi-select for tags with counts; "N of M projects", a clear-filters button, and an empty state ("Nothing matches. Clear filters"). Cards (`ProjectCard`): title, type badges, timeline and project text, up to 4 tags, summary when set, link to `getProjectPath`. Filters live in the URL (`q`, `type`, `tag`), so back and forward and a shared link restore them; the page itself stays static.
3. **Project page** (`app/(site)/portfolio/[slug]/page.tsx`, server): `generateStaticParams` from `getPortfolioItems()`, `dynamicParams = true`, `revalidate = 3600`; unknown slug gives `notFound()`; title as h1, type badges, timeline, project, tags, an "Open project" button (`rel="noopener noreferrer"`, new tab) only when `Project URL` is set, a back link to `/portfolio`, and the body through `BlockRenderer` from `getPortfolioBody(item.id)`; an empty body shows nothing extra. `generateMetadata` gives the title and summary.
4. **Housekeeping.** Remove the step 8 `/body-check` page (this step replaces its portfolio half; recipe bodies get checked in step 12). Add `getProjectPath` and switch `FeaturedWork` to it. Update the `AGENTS.md` map. Add the redirect note to `master-plan.md`'s step 14 line only (no other plan edit).

Not in this step: the root-slug redirects, sitemap and feed entries (step 14); recipe pages (12); Notion webhooks (13); a `Summary` column fill (content, owner's choice).

## Policies that apply
- core: tests-in-the-step, no-secret-leakage
- karpathy: goal-driven-execution, simplicity-first, surgical-changes, think-before-coding
- ponytail: minimum-code, reuse-ladder
- tdd: tests-first, meaningful-assertions
- react: follow-existing-patterns, typed-and-complete-ui
- security: validate-at-boundaries
- nextjs: choose-revalidation-on-purpose, read-installed-docs-first, server-client-boundaries, internal-links, secrets-stay-on-the-server
- notion: official-api-pinned-version, public-content-privacy, read-at-revalidation-not-per-visit, read-only-site-token, schema-tolerant-reads, stable-urls
- mantine: mantine-first, style-props-then-scss-modules, atomic-component-folders

## Verification
- `pnpm test` → typecheck, lint, format, `node:test` and Vitest all pass, including the new suites (filter logic with real-shaped items; URL round trip; `findProject` for a missing slug; component tests for the index, card and project page).
- Stop `pnpm dev`, then `pnpm build` → passes; page count not lower than step 8's 70 (12 project pages added, `/body-check` removed).
- All 12 slugs resolve at `/portfolio/<slug>` (status 200) and an unknown slug shows the 404 page with `noindex` (HTTP 200: a soft 404, ruled acceptable until step 14, see Disputes); the old root URLs (`/atomic-components`, `/burnout`) still return 200 from the legacy route.
- `Published` off hides a page: unit test on `findProject` and `getPortfolioItems` mapping; live check by unticking one row in Notion after revalidation (developer's check 5).
- Rule check: no raw `div`/`span`/`a`/`img` or `style=` in new components without a comment; every component folder has its `.test.tsx`.
- Legacy check: `/cookbook`, `/resume` and one recipe page still load unchanged.

## Functional checks (for the developer to try by hand)
1. Open `/portfolio` on desktop and a phone-width window, dark then light → all 12 projects listed, newest first; no overflow; header shows Portfolio as active.
2. Type "react" in the search → the list narrows instantly; pick the type "Interesting Reads" → only those 3 remain; clear filters → all 12 return.
3. Pick two tags (for example React and Vite) → only projects with both remain; the URL changes; press Back and Forward → filters follow; reload and open the URL in a new tab → same filtered list.
4. Filter to nothing (search "zzzz") → the empty state with a clear button, no console errors.
5. Open a project with a Project URL → heading, meta, the Notion body (headings, lists, images with captions, bookmarks) and an "Open project" button that opens in a new tab; open a project with no URL → no button.
6. Untick Published on one project in Notion and wait for revalidation (or restart dev) → it leaves the index and its page shows the 404 page; tick it back.
7. Tab through the index and a project page → visible focus, filters reachable by keyboard.

Approved: 2026-12-29

## Implementation log
- Preflight (2026-12-29): on `redesign/v2`; `main` 0 commits ahead of this branch; step 8 is done. Not mine (left unstaged): `docs/plans/redesign/discovery/open-questions.md` (image-cropping idea).
- Implementation (2026-12-29, uncommitted): tests first. `lib/portfolio/portfolio.test.ts` and the `getProjectPath` test failed on the missing exports; the three component suites failed on unresolved imports; the `FeaturedWork` href assertion failed (`/atomic-components` vs `/portfolio/atomic-components`) before the code changed. One of my own expectations was wrong (truncated `%A` decodes to `\uFFFD%A`) and was corrected in the test, not the code. New: `lib/portfolio/portfolio.ts` (filterItems, tagCounts, findProject, readFilters/writeFilters with bounds, safeProjectUrl), `components/modules/portfolio/{ProjectCard,ProjectDetail,PortfolioIndex}`, `app/(site)/portfolio/page.tsx` and `[slug]/page.tsx`. Changed: `slug.ts` (`getProjectPath`), `FeaturedWork`, `package.json` (`test:unit`), `AGENTS.md` map, `master-plan.md` step 14 line. Deleted: `app/(site)/body-check/`. `pnpm test` passes (147 unit, 91 component). Live on dev: `/portfolio` and all 12 `/portfolio/<slug>` 200; "Open project" on the 9 that have a URL; old root URLs still 200. Not checked: real-browser interaction (keyboard, back/forward), `pnpm build` (verifier).
- Verify results:
- Review findings and rounds:
  - Round 1 (verifier): production `/portfolio/<unknown>` returned 200 (plan needs 404); also credentials in `safeProjectUrl`, slug test for `/portfolio/<slug>`, literal `/portfolio` links, unnamed type chip group.
    - Fix 1 (tried, then reverted after the production check; see Disputes): installed docs (`loading.md` Status Codes, `streaming.md`) say a real 404 needs the not-found to fire before any Suspense boundary streams, and the root `app/loading.tsx` is one; `generateMetadata` is awaited before streaming for HTML-limited bots, and `htmlLimitedBots: /.*/` (documented in `generate-metadata.md`) makes that true for every visitor. So `generateMetadata` now calls `notFound()` for an unknown slug and `next.config.js` sets `htmlLimitedBots`. Test first: `app/(site)/portfolio/[slug]/page.test.tsx` failed (`generateMetadata` resolved `{}`), then passed. A layout-level `notFound()` was not tried: layouts sit inside the root `loading.tsx` boundary too. A `proxy` check is the other documented route but would read Notion on every request (against `read-at-revalidation-not-per-visit`). On `pnpm dev` the status stayed 200 for both a browser and a bot user agent (dev serves unknown slugs from a cached entry: `x-nextjs-cache: HIT`), so dev cannot confirm either way. Side effect: blocking metadata applies site-wide, including legacy `app/[pageId]` (its metadata is now awaited before streaming; its code is untouched).
    - Fix 2: `safeProjectUrl` rejects usernames and passwords; tests first (`https://user:pass@`, `https://user@`, `https://:pass@`, `data:`).
    - Fix 3: `slug.test.ts` asserts the 12 hand-written `/portfolio/<slug>` paths from the portfolio titles and no collisions.
    - Fix 4: `portfolioIndexPath` in `lib/notion/slug.ts`, used by `getProjectPath`, `ProjectDetail`, `FeaturedWork` and `SiteHeader`.
    - Fix 5: the type chips sit in `role='group' aria-label='Filter by type'`; the test finds the group by that name.
    - Tooling note: the new route test as `page.test.ts` made `oxlint` report `no-floating-promises` in every `node:test` file; as `.test.tsx` it is clean, so `vitest.config.ts` `include` now has `app/**/*.test.{ts,tsx}`.
- Disputes:
  - Unknown slug returns HTTP 200 with the 404 UI and noindex (soft 404), same as legacy unknown URLs. Cause: root app/loading.tsx Suspense boundary streams status before notFound() resolves. Tried: notFound() in generateMetadata with htmlLimitedBots: /.*/ (production check: still 200). Ruled by the developer 2026-12-29: accept for now; a real 404 comes in step 14 when root loading.tsx is removed (dynamicParams=false and a request-time proxy lookup rejected: they break R3 and read-at-revalidation-not-per-visit). The `htmlLimitedBots` setting and the `notFound()` in `generateMetadata` were reverted (unknown slug: metadata is `{ title: 'Not found' }`, the page calls `notFound()`).
- Changes requested by the developer:
- Final verify: `pnpm test` passes (typecheck, lint, format, `node:test` 150 pass, Vitest 24 files / 95 tests). The last full `pnpm build` (81/81 pages, 310 s) ran with the `htmlLimitedBots` attempt in place; that setting is reverted, so `next.config.js` is identical to the committed version, which built clean before (first round: 81/81 pages). On the production server: `/portfolio`, all 12 `/portfolio/<slug>`, `/atomic-components`, `/burnout`, `/cookbook`, `/resume` return 200, `/blog` 308, no `X-Amz` or `amazonaws` in `/` or a project page.
- Not done: the filter interactions in a real browser (keyboard, Back/Forward); a final rebuild after the revert.
- Not mine (left unstaged): `docs/plans/redesign/discovery/open-questions.md`.
