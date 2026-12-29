# Survey: redesign
Facts about the starting point, gathered 2026-12-28 before any change. No design here.

## Repository
- Next.js 16.3.4 (App Router, Cache Components off), React 19, TypeScript 7, pnpm 11, Node from `.nvmrc` (26 locally). ESM, no semicolons, oxfmt and oxlint. Two unit tests (`lib/merge-navigation-record-maps.test.ts`).
- `main` was one commit ahead of `origin/main`: `Adds opencode project` (agent docs and skills only). The working tree was clean. (The "uncommitted work" in the brief turned out to be this unpushed commit.)
- Pages: `app/page.tsx` and `app/[pageId]/page.tsx`, both `revalidate = 10`, `maxDuration = 60`. `app/sitemap.xml`, `feed`, `robots.txt`, `api/search-notion`, `api/social-image`.
- Rendering and data: `components/NotionPage.tsx` (react-notion-x with overrides, custom header, theme toggle), `lib/notion.ts`, `lib/notion-api.ts` (unofficial client), `lib/get-site-map.ts` (60 s cache), `lib/resolve-notion-page.ts`, `lib/map-page-url.ts`.
- `site.config.ts`: `rootNotionPageId` = the public "Tanner Juby" page, `domain: 'tannerjuby.com'` (a host that does not resolve; the registered domain is `tannerjuby.me`), custom navigation to Resume, Portfolio, Cookbook.
- CI: one workflow, `.github/workflows/build.yml` (checks only). Content changes are never deployed; the site polls Notion.

## How content refreshes today
ISR with `revalidate = 10`: a visit after 10 s gets the stale copy and starts a background rebuild; the next visit gets the fresh one. That is why a force refresh "works". A new page can take about a minute to resolve (site-map cache). react-notion-x does no caching.

## Notion at the start
- Workspace is on the Free plan; guests only on some pages; none on the private website page.
- The public root page "Tanner Juby" holds a gallery database "Looking for more?" whose rows are Cookbook, Portfolio and Resume. Anything under the root gets a public URL on the old site.
- Cookbook page: inline database "Juby Cookbook" (46 recipes; Name, Overview, Tags with 16 options) and 5 saved views (All, Sourdough, Dinners, Desserts, Mama Juby). Recipe bodies: an `Ingredients` heading with bulleted lines (`1 1/2 tbsp (13 grams) poppy seeds`), `Instructions`, often images; 25 recipes carry an "Inspiration" bookmark; Italian Pastas is several recipes on one page; Sourdough Bread has a starter section and a loaf section.
- Portfolio page: inline database (12 items; Name, Type, Tags, Timeline, Project, Project URL, Created time). Resume: a free-text page with a PDF link, profile, skills, three jobs and education.
- 547 ingredient lines across 46 recipes: 92% start with a parseable quantity, 70% carry a grams value, 12 are ranges, 43 are "to taste / as needed" lines that should not scale.

## Live site facts
- The sitemap listed 59 paths; four more recipes were live (HTTP 200) but missing from it (`mashed-cauliflower`, `pesto-tortellini-zuppa-toscana`, `sourdough-banana-bread`, `sourdough-pumpkin-cinnamon-roll-focaccia`). The sitemap advertised the non-resolving `tannerjuby.com`.
- Baseline `pnpm build`: compile 3.7 min, 69 static pages in 4.0 min, about 310 Notion page fetches.
- Vercel project is connected to GitHub (`main` auto-deploys, Hobby plan). Canonical domain `tannerjuby.me`.

## Assets
- 26 owner photos added to `public/` (untracked): 15 contained GPS coordinates; several show the owner's child.

## Constraints
- No Notion write access except the owner's Notion connector in the agent session; the site's own connection is read-only.
- The repo sits in a synced `~/Documents` folder: rapid delete-and-write cycles create `name 2.ext` conflict copies.
- Node's built-in test runner strips types but cannot resolve extensionless imports.
