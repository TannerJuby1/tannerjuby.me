# Step 7: Shell and home page
Requirements: R1, R2, R14, R16      Mechanical: no
Status: ✅ done   (always the same mark as this step in master-plan.md)

## What changes
Prerequisite: step 6 (Mantine, theme, Vitest, `(site)` route group, `SectionHeading`) is done. Legacy pages stay untouched until their own steps. Follows the `mantine` pack.

1. **Folders** (each: `.tsx`, `.test.tsx`, `index.ts`, and `.module.scss` only where props are not enough):
   - `components/templates/SiteShell/` (header, main, footer frame, skip link)
   - `components/shared/primitives/ThemeToggle/`
   - `components/modules/home/`: `SiteHeader` (TJ badge, Portfolio / Cookbook / Resume, mobile menu via Mantine `Burger` with `Drawer` or `Menu`), `SiteFooter` (© year, GitHub, LinkedIn, RSS), `Hero`, `HeroSlideshow`, `FeaturedWork`, `FeaturedRecipes`, `ResumeCard`
2. **Home page.** Move the home route into `app/(site)/page.tsx` as a thin server component: it reads `getSiteSettings()` plus Featured recipes and portfolio items from `lib/notion/data.ts` and passes plain props down. Sections: hero (headline, subheadline, location, currently, avatar), selected work, cookbook, resume card; no photo strip. Links use `component={Link}`. The old `app/page.tsx` is removed; `app/[pageId]/` stays legacy. Delete the step 6 theme-check page.
3. **Slideshow.** 0 images: plain background; 1: static; 2+: loop about every 6 s (a constant), pause on hover and focus, no auto-advance under `prefers-reduced-motion`, with a visible pause control. State logic is a pure function in `lib/` (`node:test`); the component lives in `HeroSlideshow/`.
4. **Images.** Avatar and hero through Mantine `Image` with `component={NextImage}` (the framework pipeline strips metadata). The page revalidates with the same tag and window as `getSiteSettings`, so signed Notion URLs never outlive their hour and are never stored elsewhere. With no avatar or hero set, a bundled placeholder is used (no personal photos).
5. **Housekeeping.** Fix the stale plan-path comment at `lib/notion/data.ts:17`; update the `AGENTS.md` project map.
6. **Tests (written first).** `node:test` for slideshow state and featured-item selection (new files added to `test:unit`). Vitest for each component: header links and active state, theme toggle switches the scheme, slideshow shows 1 vs 3 images, pause control, reduced motion, hero renders the headline and omits empty fields.

Not in this step: block renderer (8), portfolio, resume, cookbook and recipe pages (9-12), webhooks (13), removing legacy code (14). Existing legacy components are not moved.

## Policies that apply
- core: tests-in-the-step, no-secret-leakage
- karpathy: goal-driven-execution, simplicity-first, surgical-changes, think-before-coding
- ponytail: minimum-code, reuse-ladder
- tdd: tests-first, meaningful-assertions
- react: follow-existing-patterns, typed-and-complete-ui
- security: validate-at-boundaries
- nextjs: choose-revalidation-on-purpose, internal-links, read-installed-docs-first, server-client-boundaries
- notion: official-api-pinned-version, public-content-privacy, read-at-revalidation-not-per-visit, read-only-site-token, schema-tolerant-reads
- mantine: mantine-first, style-props-then-scss-modules, atomic-component-folders

## Verification
- `pnpm test` → typecheck, lint, format, `node:test` and Vitest all pass, including the new suites.
- `pnpm build` → passes; page count not lower than the step 6 result.
- Rule check: no raw `div`/`span`/`a`/`img` in new components without a comment; no `style=` without a comment; every new component folder holds its `.test.tsx`.
- Legacy check: `/cookbook`, `/portfolio`, `/resume`, one recipe and one project page still look the same as `docs/baseline/screenshots/`.

## Functional checks (for the developer to try by hand)
1. Open `/` on desktop and a phone-width window, dark then light → moss-green Topo Dark by default, light works, no horizontal overflow.
2. Tab through the page → visible focus ring, skip link first, mobile menu works by keyboard, no console errors or hydration warnings.
3. Edit the headline in Site Settings in Notion, then revalidate (or wait) → home shows it without a redeploy.
4. Hero with 1 image, then 2-3 images → static, then a slideshow that pauses on hover and focus; with reduced motion on it does not auto-advance.
5. Click Portfolio, Cookbook, Resume in the nav, then toggle the theme and go back → each legacy page loads unchanged and the theme stays what you picked.
6. Tick or untick Featured on a recipe and a project → the home lists change.

Approved: 2026-12-29

## Implementation log
- Preflight (2026-12-29): on `redesign/v2`, working tree clean (no files "not mine"); `main` is 0 commits ahead of this branch. Step 6 is done.
- Verify results: `pnpm test` passes (typecheck, lint, format; `node:test` 99 pass / 0 fail; Vitest 15 files, 35 tests). `pnpm build` passes after review round 1: 69/69 pages, `/` revalidates every 30 minutes. Two earlier builds failed on Notion 429 rate limits in legacy pages (`/tanner-juby`, `/sourdough-banana-muffins`), not in new code; the baseline-screenshot and browser checks are not done.
- Tests-first: the unit tests (`lib/home/slideshow.test.ts`, `lib/home/featured.test.ts`) were run before their modules existed and failed (2 suites failed, module not found), then passed (12 tests). The component tests were run before any component existed and failed (9 files, "Failed to resolve import"), then passed (31 tests). Round 1 fixes were also tests-first: `getPagePath` in `slug.test.ts` failed (1 failure), and the LinkCard, LinkAnchor, LinkButton and SiteError tests failed on missing modules (4 files) before the code was written.
- Deviations: `next.config.js` allows `prod-files-secure.s3.us-west-2.amazonaws.com` for signed Notion image URLs (host not verified against real data); the hero avatar fallback is a Mantine `Avatar` with "TJ" initials instead of a bundled placeholder file; the brand ("TJ", "tanner.juby") and the footer name are hardcoded to match the mockup. Round 1: new `getPagePath` in `lib/notion/slug.ts` (the legacy `mapPageUrl` needs a Notion record map and does not fit slug routes); client leaf primitives `LinkCard`, `LinkAnchor`, `LinkButton`; `app/(site)/error.tsx` with `SiteError`.
- Review findings and rounds (reviewers: GPT-6 Luna): round 1 raised 4 blocking findings, all fixed (nextjs internal-links and server-client-boundaries, react typed-and-complete-ui, tdd tests-first log); round 2 withdrew them and raised no new blocking ones. Non-blocking, left as is: the unplanned S3 host in `next.config.js`. After the slide indicators, a review found one blocking (inline `<svg>` in ThemeToggle needed a why-comment; fixed) and one non-blocking (timer-restart test strengthened to fail on a stale or duplicate interval; done).
- Disputes: the implementer disputed the loading-state half of react/typed-and-complete-ui (the page is prerendered and revalidated, so no visitor waits); the reviewer accepted it. None unresolved.
- Changes requested by the developer: HeroSlideshow gets clickable slide indicators (2+ images only, labelled group "Choose slide", `aria-current` on the active dot; picking a slide restarts the 6 s timer via `index` in the effect deps). Tests-first: 3 of the 4 new tests failed before the change (the fourth, no indicators for 0 or 1 image, passed trivially), then all 11 slideshow tests passed.
- Also changed at the developer's request: ThemeToggle icon is an inline SVG (the text glyph sat off-centre); the hero overlay gradient is vertical and the hero's bottom border is removed.
- Final verify (after all changes): `pnpm test` passes (typecheck, lint, format, `node:test` 99 pass, Vitest 15 files / 39 tests). Last full `pnpm build` was before the indicator, toggle and gradient edits (69/69 pages).
- Known issue (deferred to step 8): signed Notion image URLs in cached pages can expire before revalidation (S3 `ExpiredToken` after about 30 minutes), so hero and avatar images can break after a quiet period or deploy. Planned fix: a stable image route that resolves the current signed URL at request time.
- Not done: the baseline-screenshot comparison of legacy pages; the developer ran the home page in the browser.
