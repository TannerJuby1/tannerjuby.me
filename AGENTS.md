## Conventions

- use `pnpm`
- use modern typescript (esm, no commonjs)
- no semicolons
- oxfmt for formatting (`pnpm fix:format`)
- oxlint for linting (`pnpm fix:lint`)
- new UI (under `app/(site)/`) is built with Mantine: Mantine components first, style props before SCSS modules (`Name.module.scss`), the `style` prop only as a last resort; theme in `lib/theme/theme.ts`. Legacy pages and `components/Notion*` do not use Mantine and are untouched until cutover.
- one folder per component: `Name.tsx`, `Name.test.tsx`, `index.ts` (+ `Name.module.scss` if needed), under `components/templates/`, `components/modules/<feature>/` or `components/shared/<kind>/`; imports point downward only

## How we work

This project uses [basic-sdlc](~/Documents/Development/AI/basic-sdlc), installed in `.sdlc/` and `.opencode/`. Settings, check commands and models are in `.sdlc/config.yaml`; the rules are the policy packs it enables (`.sdlc/packs/`), not files in this repo.

- `/sdlc-status` says where the work is. `/sdlc-plan-story`, `/sdlc-implement-step <n>` and `/sdlc-finish` run the gated flow; `/sdlc-models` applies the models.
- The active plan is `docs/plans/redesign/` on branch `redesign/v2`. Start there: `intent.md`, `design.md`, `spec.md`, `master-plan.md`, and `discovery/` for the reasoning behind each architecture decision.
- **Nothing is committed, pushed or opened without the developer's approval.** Leave changes uncommitted and say what is ready to review.
- **Adding a rule or skill:** when the developer asks to add one to this project, also add it to basic-sdlc (`~/Documents/Development/AI/basic-sdlc`) in the relevant pack, and enable that pack here, instead of keeping a project-only copy. See `docs/pack-maintenance.md` in basic-sdlc. Facts that belong only to this project stay here.
- Project-local skills in `.opencode/skills/`: `diagnosing-bugs` for debugging and performance regressions; `handoff` to prepare another session to continue the work.

## Project context

- tannerjuby.me: a personal portfolio, cookbook and resume. Next.js 16 App Router, React 19, pnpm, deployed on Vercel (Hobby). Canonical domain `tannerjuby.me`.
- **Notion is the CMS**, read through the official API (`@notionhq/client`, `Notion-Version` pinned in `lib/notion/client.ts`) with a read-only connection named "tannerjuby.me website". Token: `NOTION_TOKEN` in `.env.local` and Vercel, server-only, never committed. Data source ids are in `site.config.ts`.
- The CMS is the private page **Personal Website CMS**: Site Settings; Cookbook (Recipes, Ingredients, Recipe Ingredients); Portfolio (Portfolio Items); Resume (Resume Entries, Skill Groups). A new row in Recipes or Portfolio Items is a new site page; `Published` hides one; `Featured` shows it on the home page. Details and the reasoning: `docs/plans/redesign/discovery/cms-architecture.md` and `content-model-ingredients.md`.
- The old site still reads the legacy public Notion tree through the unofficial API (`react-notion-x`) until cutover; do not edit, move or delete those pages. New code uses `lib/notion/` and `lib/recipes/`.
- Notion is read at build and revalidation time, not per visit. See `discovery/caching-and-delivery.md`.
- Photos in `public/` must have no EXIF or GPS data; raw originals live in the gitignored `source-photos/`. See `discovery/privacy-and-security.md`.
- The scripts in `scripts/content-migration/` are a one-off migration; delete them after cutover.

## Project map

| Area | Where |
| --- | --- |
| Routes and layouts | `app/` (`layout.tsx`, legacy `[pageId]/`); new pages in `app/(site)/` (`page.tsx` is the home page, `layout.tsx` adds Mantine and `SiteShell`, `portfolio/` is the index and `portfolio/[slug]/` the project pages, their permanent URLs; `resume/` is the resume page, `cookbook/` the cookbook index and `cookbook/[slug]/` the recipe pages, their permanent URLs, linked through `getRecipePath`; `subscribe/` explains RSS; the old root recipe URLs still work through the legacy route until step 15); `app/feed/route.ts` (the one legacy file step 13 replaced) serves the RSS feed of recipes and projects at `/feed` |
| New UI components | `components/templates/` (`SiteShell`, `SiteProviders`), `components/modules/home/` (header, footer, hero, featured sections), `components/modules/blocks/` (`BlockRenderer` and its block parts), `components/modules/portfolio/` (`PortfolioIndex`, `ProjectCard`, `ProjectDetail`, `ProjectToc`), `components/modules/resume/` (`ResumePage`, `ResumeEntryItem`, `SkillGroups`), `components/modules/cookbook/` (`CookbookIndex`, `RecipeCard`), `components/modules/recipe/` (`RecipePage` server, `RecipeIngredients` and `CookMode` client, `RecipeFact`), `components/modules/subscribe/` (`SubscribePage`), `components/shared/primitives/` (`SectionHeading`, `ThemeToggle`, link primitives with a `tone`, `FilterChip`, `PageHeader` (every page's h1 and sub heading), `PageContainer` (the one content width), `OutLinkButton`, `TopoBackground` (a fixed page layer and a hero layer), `CardCover`, `EmojiTile`, `CoverBanner` (only when a cover exists)); pure logic for them in `lib/home/`, `lib/portfolio/` (filters and their URL form) and `lib/resume/` (period and entry lines) and `lib/cookbook/` (search text, filters and their URL form, the server-built card props), `lib/topo/` (page-to-place map, `topoTileFor`), `lib/covers/` (`topicEmoji`, tile colour, initial) and `lib/feed/` (feed items and XML); colour decisions are constants in `lib/theme/tokens.ts`; `lib/safe-url.ts` is the shared https-only link check |
| Notion reads (new) | `lib/notion/` (client, queries, mappers, tagged cached getters in `data.ts`; `headings.ts` heading ids and the table of contents list; `blocks.ts` page bodies; `media.ts` and `media-response.ts` the stable image path, `coverPath`/`coverSrc` for page covers) |
| Images and files | `app/media/` serves Notion images by stable signed path (`/media/block/<id>/<sig>`, `/media/site/...`, `/media/page/<id>/<sig>` for a Notion-hosted page cover); pages never hold a signed Notion URL. |
| Topography | `public/topo/` the six terrain SVGs (the first five from `docs/design/topo/`, `black-hills` from `scripts/topo/terrain.mjs`), each with a `<place>-pins.svg` of named peaks, passes, towns and ski areas (outlined text, drawn by `scripts/topo/pins.mjs` from `lib/topo/pins.ts`; `scripts/topo/verify-pins.mjs` checks them against the terrain tiles), and `public/topo/tiles/` the 16 card tiles (`scripts/topo/tiles.mjs`); `lib/topo/topo.ts` holds the place table, the page-to-place map and the Web Mercator math; `scripts/topo/check-public-metadata.mjs` lists metadata of what is under `public/` (expects none) |
| Recipe logic (new) | `lib/recipes/` (join, ingredient families, scaling, `display.ts` the displayed line and the browser-safe props, `wake-lock.ts` the cook-mode controller) |
| Legacy Notion rendering | `components/NotionPage.tsx`, `lib/notion.ts`, `lib/resolve-notion-page.ts` (to be removed) |
| URL mapping | `lib/map-page-url.ts`, `lib/get-canonical-page-id.ts` |
| Site configuration | `site.config.ts`, `lib/site-config.ts`, `lib/config.ts` |
| Styles | `styles/`, `components/*.module.css` (library styles are imported before project overrides in `app/layout.tsx`) |
| Design references | `docs/design/` (approved mockups), `docs/baseline/` (live URL list, screenshots) |

## Testing

`pnpm test` runs typecheck, lint, format, unit tests and component tests. Logic tests use `node:test` and `node:assert/strict`, run by `pnpm test:unit`, which lists each suite explicitly: add a new test file to that script. Component tests (`components/**/*.test.tsx`) use Vitest and Testing Library, run by `pnpm test:components`; render through `test-utils/render.tsx` (inside `MantineProvider`) and assert what the user sees. Mock only external APIs; assert independent expected values, not the implementation's own algorithm. Visual changes are checked in a browser (mobile, light and dark, keyboard, no console errors).

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
