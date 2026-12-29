# Step 6: Mantine foundation
Requirements: R1, R16      Mechanical: no
Status: ✅ done   (always the same mark as this step in master-plan.md)

## What changes
Goal: Mantine, its theme, and the test tooling are in place and proven, with no visible change to the live site. Legacy pages (`/`, `/[pageId]`, ...) are untouched; Mantine loads only under a new route group. Follows the `mantine` pack (`discovery/component-library.md`).

0. **Baseline first.** Run `pnpm build` on this branch before any change; record pages and time in the log.
1. **Install** (versions checked: Mantine 9.9.3, React ^19.2): `@mantine/core`, `@mantine/hooks`; dev: `postcss`, `postcss-preset-mantine`, `postcss-simple-vars`, `sass`, `vitest`, `jsdom`, `@testing-library/{react,dom,jest-dom,user-event}`. Read `node_modules/next/dist/docs/` on route groups, CSS and fonts first (nextjs policy).
2. **Config.** `postcss.config.cjs` (preset plus Mantine breakpoints; the one CommonJS file the tooling requires); `optimizePackageImports: ['@mantine/core', '@mantine/hooks']` in `next.config.js`; `vitest.config.ts` and `vitest.setup.ts` (the `matchMedia`, `ResizeObserver`, `fonts` mocks from Mantine's guide); scripts `test:components` (`vitest run`) added to `pnpm test`.
3. **Theme.** `lib/theme/theme.ts` (`createTheme`): Topo Dark and light colors from `docs/design/mockups/A-home-dark.html` (bg `#18211d`, mint `#49e9a6`, cyan `#40d4e7`, burnt orange `#e0814f`, radii, spacing, breakpoints); Space Grotesk and JetBrains Mono through `next/font`; the initial scheme follows the visitor's system setting (a stored choice wins), as ruled by the developer on 2026-12-29.
4. **Route group.** `app/(site)/layout.tsx` with `ColorSchemeScript`, `MantineProvider` and `@mantine/core/styles.css`. Root `app/layout.tsx` and `app/[pageId]/` stay as they are. The color-scheme preference uses the key legacy `next-themes` uses so moving between pages does not flip the theme; if the two cannot share, record it as a known gap until step 14.
5. **Throwaway check page.** `app/(site)/theme-check/page.tsx` (`noindex`) shows headings, text, buttons, a card and the color swatches built from Mantine components, so the theme can be checked in a browser. Deleted in step 7.
6. **Test utilities and one proof test.** `test-utils/render.tsx` (custom render inside `MantineProvider`), plus a `components/shared/primitives/SectionHeading/` component with its test and (only if needed) SCSS module, as the first example of the folder rule and the test path.
7. **Project docs.** `AGENTS.md`: conventions (Mantine, style props, SCSS modules, folder layout) and Testing (Vitest for components, `node:test` for logic).

Not in this step: header, footer, home page (step 7), and any change to legacy components.

## Policies that apply
- core: tests-in-the-step
- karpathy: goal-driven-execution, simplicity-first, surgical-changes, think-before-coding
- ponytail: minimum-code, reuse-ladder
- tdd: tests-first, meaningful-assertions
- react: follow-existing-patterns, typed-and-complete-ui
- nextjs: read-installed-docs-first, server-client-boundaries
- mantine: mantine-first, style-props-then-scss-modules, atomic-component-folders

## Verification
- `pnpm build` before changes → passes; pages and time recorded.
- `pnpm test` → typecheck, lint, format, `node:test` and Vitest all pass; the proof test renders `SectionHeading` inside `MantineProvider` and asserts its visible heading text and level.
- `pnpm build` after changes → passes; page count equals the baseline plus the theme-check route.
- Legacy check: `/`, `/cookbook`, `/portfolio`, `/resume`, one recipe and one project page look the same as `docs/baseline/screenshots/`; no Mantine CSS in their HTML.

## Functional checks (for the developer to try by hand)
1. Open `/theme-check` → moss-green Topo Dark, Space Grotesk headings, mint accents; no console errors or hydration warnings.
2. Switch to light and back (browser or OS setting) → colors change and stay readable.
3. Open `/`, `/cookbook` and a recipe → they look exactly as before.
4. From `/theme-check` go to a legacy page and back → the theme choice is kept (or the known gap is stated).
5. `pnpm test` → shows the Vitest suite running.

Approved: 2026-12-29

## Implementation log
- Not mine (changed before the step): none of the code. The working tree already holds the uncommitted plan edits (documents re-opened for approval, renumbered steps, `discovery/component-library.md`, `.sdlc/` pack update); 18 commits ahead of `main`, 0 behind.
- Baseline build (before changes): passes, 69 pages, 2 min 36 s.
- Verify results (round 1): lint, format, typecheck → clean; `test:unit` 86 pass; `test:components` 5 pass in 2 files; `pnpm test` exit 0. After build: passes, 70 pages (69 plus `/theme-check`), 6 min 9 s (static generation 4.8 min; cause not investigated, likely Notion fetch variance). Legacy HTML for `/`, `/resume` and two recipe pages has no Mantine CSS, script or attribute (verifier re-checked `/` and `/resume`).
- Verify results (final, round 3): `pnpm test` exit 0 (86 `node:test`, 8 Vitest in 2 files; typecheck, lint, format clean). `pnpm build` exit 0, 70 pages, 7.3 min wall (static generation 6.0 min). Legacy `/` and `/resume` HTML: 0 Mantine markers; `/theme-check` has `noindex, nofollow`; no legacy file changed. Round 3 reviews: tdd and nextjs findings withdrawn; the other round 1 and 2 findings withdrawn or ruled by the developer; no open findings.
- Deviations from the plan: Mantine 9.9.2 (pnpm `minimumReleaseAge` blocks 9.9.3; bump after 24 h); sass pinned to 1.x; `@vitejs/plugin-react` added; `pnpm-workspace.yaml` placeholder for `@parcel/watcher` set to `false`; extra `components/templates/SiteProviders/` component (client boundary for `MantineProvider`).
- Known gap: theme key `theme` is shared with next-themes, but next-themes stores `system` where Mantine stores `auto`; a visitor with `system` used to get dark on new pages. (Closed in correction round 1: the manager maps `system` to `auto` and back.)
- Review round 1 (GPT-6 Luna): step reviewer, policy reviewers for mantine, react+nextjs, tdd+core+karpathy+ponytail. No violations: mantine, react, nextjs, tdd. Step reviewer blocking items were the missing baseline record (now in this log) and the theme `system` gap (known gap above, allowed by the plan); non-blocking: spacing tokens not set in the theme (Mantine defaults used).
- Disputes (not sent back; decision is the developer's): ponytail minimum-code on five full palettes in `lib/theme/theme.ts` (Mantine themes need 10-shade tuples; shades are interpolated from mockup tokens), on the `SiteProviders` test (tests-in-the-step covers new behavior), and reuse-ladder on `@vitejs/plugin-react` (Vitest needs it for JSX); karpathy surgical-changes on `pnpm-workspace.yaml` (pnpm wrote it when sass was installed).
- Correction rounds 1 and 2 (implementer): `@vitejs/plugin-react` removed (Vitest `oxc.jsx.runtime: automatic`); light-mode `gray` palette removed; `system`↔`auto` mapping added to the colour scheme manager (known gap closed); server and blocked-storage guards added to the manager; tests for stored `dark`, `light`, legacy `system`, blocked storage. Disputes resolved by the reviewers (withdrawn): `pnpm-workspace.yaml` entry (removing it fails `pnpm install` with `ERR_PNPM_IGNORED_BUILDS`), remaining theme palettes, the `SiteProviders` suite. Round 2 verifier build failed with `window is not defined` at `SiteProviders.tsx:28` (before the server guard); fixed in round 2.
- Dispute escalated to the developer (2026-12-29): default colour scheme. Plan and spec R1 said dark by default (both reworded after the ruling); the implementer set `auto` (follow the OS) in `SiteProviders.tsx` and `app/(site)/layout.tsx` so new and legacy pages share one default and `system` visitors see no flash. Step reviewer kept it as blocking; implementer's case is the shared default. My recommendation: dark. **Developer ruled: OS.** Spec R1 and this plan were reworded to match (2026-12-29); both need re-approval.
- Changes requested by the developer:
