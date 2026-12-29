# Discovery: Component library and UI conventions
Date: 2026-12-29      Status: active

## Question
Build the new UI from scratch with CSS modules, or on a component library? What are the rules for components and styling?

## Evidence
- `package.json` (checked 2026-12-29) has no UI library; styling is plain CSS and CSS modules; `next-themes` handles the theme for legacy pages.
- Mantine is at 9.9.3 (`npm view @mantine/core version`); peers: React ^19.2, `@mantine/hooks` 9.9.3. The repo is on React 19.2.8 and Next 16.3.
- Mantine's Next.js guide (mantine.dev/guides/next): needs `postcss-preset-mantine`, `ColorSchemeScript` and `MantineProvider` in the layout and `@mantine/core/styles.css`; components render on the client but entry points carry `'use client'`, so server pages can use them; compound components (`Popover.Target`) need `'use client'` or the `PopoverTarget` form; `optimizePackageImports` enables tree shaking.
- Mantine's Vitest guide: vitest, jsdom and Testing Library, a `MantineProvider` render wrapper, mocks for `matchMedia` and `ResizeObserver`.
- Legacy pages (`/[pageId]`, react-notion-x) share the root layout and global CSS until step 14.

## Options considered
- No library, CSS modules: lightest, but menus, focus handling and later cookbook filters are hand-built.
- Headless library (Radix, Base UI) for hard parts only: small, but two systems to keep consistent.
- Mantine (chosen by the owner): full component set, style props, theming, accessibility; costs a dependency and a client boundary.

## Decision
Owner chose Mantine; rules (also written to basic-sdlc's `mantine` pack, enabled here):
- Mantine components, or project components built from them; no raw HTML unless unavoidable (with a comment why).
- Style props first, then an SCSS module beside the component, then the `style` prop as a last resort.
- One folder per component with `.tsx`, `.test.tsx`, `.module.scss`, `index.ts`; layers: templates, modules (cookbook, resume, portfolio, home), shared (primitives, inputs, table); imports point downward.
- Component tests: Vitest + Testing Library (owner chose it over node:test with server rendering). Pure logic stays in `node:test`.
- Mantine is loaded only under the new route group's layout so legacy pages are not restyled; the Mantine color scheme and legacy `next-themes` share one stored preference until cutover.

## Consequences
- Adds `@mantine/core`, `@mantine/hooks`, `postcss`, `postcss-preset-mantine`, `postcss-simple-vars`, `sass`, `vitest`, `jsdom` and Testing Library; `pnpm test` gains a Vitest run.
- Replaces `styles/topo.css` plus hand CSS with a Mantine theme (`createTheme`) carrying the Topo Dark tokens.
- Legacy components in `components/` stay as they are and are deleted at step 14; they do not need to follow the folder rule.
- Risk: Mantine's global stylesheet and normalizer could leak into legacy pages; step 6 checks this against baseline screenshots.
- Rules: packs/mantine in basic-sdlc (`mantine-first`, `style-props-then-scss-modules`, `atomic-component-folders`).
