# Step 7: Shell and home page
Requirements: R1, R2, R14, R16      Mechanical: no
Status: ☐ draft   (always the same mark as this step in master-plan.md)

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

Approved: 

## Implementation log
- Not mine (changed before the step): none of the code. The working tree already holds the uncommitted plan edits (documents re-opened for approval, `discovery/component-library.md`, `.sdlc/` pack update); 18 commits ahead of `main`, 0 behind.
- Verify results:
- Review findings and rounds:
- Disputes:
- Changes requested by the developer:
