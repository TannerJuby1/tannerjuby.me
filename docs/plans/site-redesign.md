# Site redesign: new brand, official Notion API, cookbook features

Branch: `redesign/v2`. Domain: `tannerjuby.me` (Vercel).

## Summary

Redesign tannerjuby.me as a modern engineer portfolio, keep Notion as the CMS through the official Notion API (version `2026-12-01`), remove `react-notion-x`, and add cookbook search/filters, per-recipe cook mode and ingredient scaling. Pages are static and refreshed by Notion webhooks, so Notion is read at build/revalidation time only.

## Goals and constraints

1. New brand and design, **approved by the owner in mockups before any visual implementation**.
2. Notion stays the CMS. A new page in Cookbook or Portfolio creates a new site page with no code change. Existing slugs (`docs/baseline/paths.txt`) stay identical.
3. Official API, `notionVersion: "2026-12-01"`, via `@notionhq/client`. Notion calls happen only at build or revalidation time, never per visit (free plan, 180 req/min).
4. Cookbook: instant search plus multi-tag filters, shareable via URL (`?q=pasta&tag=Dinner`). Notion saved views become presets.
5. Recipe cook mode: Screen Wake Lock plus a visible on/off indicator only.
6. Recipe scaling 1x / 1.5x / 2x / 3x, including parenthetical gram values. Unparseable lines are left unchanged.
7. An edit in Notion is visible on the site within about a minute, with no redeploy (webhook plus tag revalidation, 1 hour fallback, manual secret-protected refresh route).
8. Parity: metadata, OG images, RSS, sitemap, robots, analytics, redirects, dark mode.
9. Repo rules: pnpm, ESM TypeScript, no semicolons, oxfmt, oxlint; each new test file is added to `test:unit`; read `node_modules/next/dist/docs/` before routing or caching changes.

Design inputs: minimal and precise, playful, warm; dark-first; favorite colors dark green (Keswick / army green) with burnt orange and matching blues; Noctis green/teal variants; pastel earthy tones; maps and topography. Avatar and hero come from the owner's photos (`source-photos/`, see Session log). Cookbook uses the same system with warmer accents.

## Steps

| # | Step | Status | Verification |
| --- | --- | --- | --- |
| 0 | Housekeeping: branch, domain fix, photo sanitising, baseline URL snapshot, create Notion CMS structure | Done | `pnpm test` passes. `docs/baseline/paths.txt` holds the 59 live paths. |
| 1 | Design exploration: 3 directions, each with home, portfolio index, project detail, cookbook index (search + filters), recipe (scale + cook), resume; light and dark; desktop and mobile; shown as rendered images. **Approval gate.** | Owner chose **A Topo Dark** with the moss-green background from Pastel Earth (`#18211d`). Nav: Portfolio, Cookbook, Resume. No photo library. Headline "Software engineer. Adventure enthusiast." v2 mockups: `docs/design/index.html`. **Approved**, including avatar (orange-shirt summit portrait) and sunrise-lake hero. | Owner chooses one direction in writing. |
| 2 | Notion foundation: `@notionhq/client`, token env var, `lib/notion/` typed mappers (Cookbook, Portfolio, Site Settings, Featured), pagination, `filter_properties`, tag-based caching, rate-limit-aware retries. Confirm webhooks work on the Free plan. | **Code done and tested; live verification blocked on `NOTION_TOKEN`** (owner creates the integration, shares pages) | Fixture-based unit tests. Slugs identical to the baseline snapshot. |
| 2b | **Expand: new content model in Notion** (decided with owner: structure the CMS for the new architecture instead of conforming to the old pages). Databases under Personal Website CMS: Recipes, Ingredients (one shared database, each row related to a recipe; structured Quantity, Unit, Grams, Scales), Portfolio Items, Resume Entries, Skill Groups, plus new Site Settings fields. A re-runnable migration script copies content from the old pages (Legacy ID matching) and writes a review list of anything it could not parse. The old site and old pages are untouched until cutover. | In progress: databases created; migration script next | Migration run twice gives identical results; all 46 recipes with an Ingredients section and 504 of 547 ingredient lines parse (rest flagged Scales off); review list resolved by owner. |
| 3 | Own block renderer, then remove `react-notion-x`, `notion-client`, `notion-types`, `notion-utils`. Solve expiring Notion file URLs (proxy or revalidation). | Pending | Visual diff of every baseline page, no console errors, `pnpm build` passes. |
| 3b | **Contract:** after cutover and a deploy that reads only the new databases, retire the old pages (the old "Tanner Juby" tree), drop `Legacy ID` properties, rename the new databases to their final names. Not a move: the old pages are copied from, never relocated, so the live site is never at risk. | Pending | Page IDs and slugs unchanged. Every path in `docs/baseline/paths.txt` still resolves. |
| 4 | Home page reads Site Settings and Featured from Notion, including `Avatar` and `Hero Images` (1 image = static hero, 2+ = looping slideshow, order from Notion; respects `prefers-reduced-motion`, pauses on hover/focus, first slide preloaded and server-rendered for LCP). | Pending | Edit the headline or reorder hero images in Notion and the home page updates. Hero with 1 and with 3 images both verified in a browser. |
| 5 | Design system and shell (tokens, nav, footer, theme), home, portfolio and resume page types. | Pending | Browser check: mobile and desktop, light and dark, keyboard, no hydration errors. |
| 6 | Cookbook search, tag filters, Notion-view presets, URL state. | Pending | Filter-logic tests. Browser check including back/forward. |
| 7 | Ingredient scaling parser and cook mode. | Pending | Tests built from real ingredient lines in the recipes. Device check of wake lock. |
| 8 | Content pipeline: webhook route with signature verification, tag revalidation, fallback revalidate, manual route, CI (`pnpm test` and `pnpm build` on PRs). | Pending | Create a test recipe in Notion and see it on a Vercel preview within about a minute. |
| 9 | Docs: `readme.md`, `.env.example`, `AGENTS.md` project map. | Pending | Docs match the code. |

Steps 2, 3, 6 (logic) and 7 (parser) do not depend on the design and can proceed while mockups are reviewed.

## Risks

- Slug parity (locked by a test against the baseline).
- Notion file URLs expire after about an hour (Step 3).
- Scaling cannot adjust bake times or pan sizes; show a note.
- The website needs its own read-only Notion integration token (the MCP connection used for setup is separate).
- Vercel Hobby limits on function duration.

## Stretch (separate plan later): project subdomains

`<project>.tannerjuby.me` via DNS CNAMEs to separate hosts (Vercel for frontends, Fly/Render/Railway for FastAPI). The `Project URL` property in Portfolio supplies the "Open project" link. Verify whether Databricks Apps can be opened publicly before promising that one.

## Session log

- **Uncommitted work:** none. The working tree was clean; `main` was one commit ahead of `origin/main` (`9c33894 Adds opencode project`, agent docs and skills only). The commit is on this branch; `main` has not been pushed.
- **Domain:** `site.config.ts` said `tannerjuby.com`, which does not resolve. The live sitemap advertised it as canonical. Changed to `tannerjuby.me`.
- **How refresh works today:** ISR `revalidate = 10` in `app/page.tsx` and `app/[pageId]/page.tsx`; site page list cached 60 s in `lib/get-site-map.ts`. This is Vercel, not `react-notion-x`. The only workflow is `.github/workflows/build.yml` (checks). Content changes are never deployed.
- **Notion structure found:** "Cookbook", "Portfolio", "Resume" are rows of an inline gallery database ("Looking for more?") inside the home page. Recipes are in inline database "Juby Cookbook" (`collection://c5ca39a7-3d6f-4a68-92c2-ecbb3c6a88d2`, props Name, Overview, Tags). Portfolio items are in `collection://18bce5cd-6740-80f4-904d-000bc4b8cb01` (Name, Type, Tags, Timeline, Project, Project URL, Created time). Recipe bodies use an `Ingredients` heading plus bulleted lines such as `1 1/2 tbsp (13 grams) poppy seeds`.
- **Notion CMS created (private, outside the home page, so nothing there gets a public URL):** page "Personal Website CMS" (`444ce5cd-6740-81a2-b7e0-cc8ddb49900a`) containing the inline databases "Site Settings" (`collection://444ce5cd-6740-8108-ae60-000bd76ef221`, one row "Main" seeded from the existing bio; headline text is a placeholder) and "Featured" (`collection://444ce5cd-6740-8130-b9a4-000b2f90837b`, one-way relations to the portfolio and recipe databases; no existing database was modified).
- **Photos:** 26 originals moved from `public/` to `source-photos/originals/` (gitignored; 15 had GPS). Sanitised, 2000px WebP copies in `source-photos/web/` (`photo-NN.webp`, same sort order as the originals); verified with sharp that none has EXIF, XMP, IPTC or ICC data. Only the photos a chosen design uses get copied into `public/`. Photos showing the owner's child are not to be published unless the owner says so.
- **Baseline:** `pnpm test` passes (typecheck, lint, 2 unit tests, format). `docs/baseline/paths.txt` lists the 59 live paths. Screenshots and a baseline `pnpm build` are still to do.
- **Hero and avatar are Notion-editable:** Site Settings now has `Avatar` and `Hero Images` (FILES) properties, seeded with the approved avatar and three landscape hero photos (lake, aspen ridge, ridge crest; sanitised, no people). Requirements this adds: (1) files uploaded to Notion expire as signed URLs after about an hour, so images must go through the Step 3 image strategy and `next/image` (also re-encodes and strips metadata, which protects against GPS EXIF in future uploads; the renderer must never serve Notion originals directly); (2) slideshow timing is a code constant (about 6 s) unless the owner asks for a Notion property.
- **Not changed:** existing Cookbook/Portfolio databases. Proposed later, with the owner's approval: add `Slug` and `Published` properties.
- **Step 1 mockups:** static HTML in `docs/design/mockups/` (36 pages: 3 directions x 6 page types x dark/light), PNG-equivalent renders (WebP) in `docs/design/renders/`, gallery at `docs/design/index.html`. Photos used are sanitised copies without the owner's child. All copy is sample content; resume is placeholder. Mockup findings to carry into Step 7: scaler must pluralize units (`1 cup` -> `2 cups`).
- **Baseline completed:** `docs/baseline/screenshots/` (local, gitignored, 25 MB) holds 1440px and 390px captures of the live site. Baseline `pnpm build` result recorded below once finished.
- **Environment note:** the repo lives under a synced `~/Documents` folder; quick delete-then-write cycles create `name 2.ext` conflict copies (same cause as the earlier `sharp 2` and Finder-copy commits). Render and generate into a temp dir, then copy once.
- **Baseline `pnpm build`:** passes (exit 0). Compile 3.7 min, static generation 69/69 pages in 4.0 min, about 310 Notion page fetches. This is the cost the redesign should reduce (official API plus tagged caching). Step 0 is complete.
- **Design decision (Step 1):** A Topo Dark, with B's moss-green dark background; B and C mockups removed (in git history, commit `0b45541`). Photo strip removed; home has hero, selected work, cookbook, resume. Notion Site Settings headline set to "Software engineer. Adventure enthusiast."
- **Step 2 code (committed):** `lib/notion/` has `slug.ts`, `types.ts`, `properties.ts` (mappers), `queries.ts` (injected client, schema-aware `filter_properties`, pagination via the SDK's `collectAllDataSourceRows`, unpublished pages dropped, newest first), `client.ts` (pins `notionVersion: '2026-12-01'`; the SDK default is older), and `data.ts` (server-only `unstable_cache` wrappers with tags `notion`, `notion-recipes`, `notion-portfolio`, `notion-site`; 1 h fallback, 30 min for site settings because signed image URLs expire in about 1 h). Data source IDs live in `site.config.ts`. 19 unit tests pass (`pnpm test` clean).
- **Slug parity proven:** the 58 database titles map to exactly the slugs the live site serves (test compares against `docs/baseline/paths.txt` plus four pages verified live). The old renderer already honored a `Slug` property, so adding `Slug` to the databases is backward compatible; blank falls back to the title.
- **Existing bug found:** the old site's sitemap omits recent pages (`/mashed-cauliflower`, `/pesto-tortellini-zuppa-toscana`, `/sourdough-banana-bread`, `/sourdough-pumpkin-cinnamon-roll-focaccia`; all are live, HTTP 200). The new sitemap is built from the databases, so this fixes itself in Step 3/8.
- **Next.js 16 caching facts (read from `node_modules/next/dist/docs`):** Cache Components is off, so `unstable_cache` with tags is the right tool. `revalidateTag(tag)` with one argument is deprecated; the recommended `'max'` profile serves stale content once while refreshing. **The Step 8 webhook route must use `revalidateTag(tag, { expire: 0 })` so the first visit after an edit is already fresh**, which is the owner's "see it immediately" requirement.
- **Departure:** `tsconfig.json` gets `allowImportingTsExtensions` so `lib/notion/*` can use `.ts` imports and be tested by Node's built-in runner without adding a loader. Type-checking is `noEmit`, so no build impact is expected; confirm in Step 3's `pnpm build`.
- **Optional columns:** `Published` and `Slug` are read only if the database has them. Without `Published`, everything stays visible. Adding them to the live databases still needs the owner's OK.
- **Decision (expand/contract):** the owner chose a structured content model over parsing raw text at runtime. Measured on the live recipes: 47 recipes, 547 ingredient lines, 92% start with a parseable quantity, 70% carry a grams value, 12 are ranges, and the 43 lines that do not parse are "to taste / as needed" lines that should not scale. So scaling becomes tested arithmetic on stored numbers, and the text parser exists only inside the one-off migration.
- **New databases (under Personal Website CMS):** Recipes `collection://444ce5cd-6740-819b-8b9a-000b07034e67`; Ingredients `collection://444ce5cd-6740-8141-b59e-000b93075451` (relation to Recipes, two-way "Ingredients"); Portfolio Items `collection://444ce5cd-6740-81b6-9c86-000bc3ac2521`; Resume Entries `collection://444ce5cd-6740-8140-8f6b-000b0693edfb`; Skill Groups `collection://444ce5cd-6740-816b-94e9-000bed993ca4`. Site Settings gained Title, Summary, Phone, Resume PDF. Recipes also got Servings, Yield, Total time (min) (owner asked for one total estimate only), Source URL.
- **Owner decisions:** one shared Ingredients database (with an inline per-recipe filtered view, to be attempted via API or set up once in the template); migration re-runnable until cutover; resume restructured now with identical content and only the layout changing; ingredients keep the original line in `Raw` so nothing is lost.
- **Privacy note:** the live resume publishes the owner's phone number. Migration will copy it into Site Settings > Phone only because it is already public; the owner can clear it and the site will omit it when empty.
- **Known limitation to resolve in Step 7:** unitless items ("1 large egg") will not pluralize correctly when scaled ("2 large egg"). Options: store the plural in a Note, or show "2 x large egg".
