# Redesign tannerjuby.me: Topo Dark on a structured Notion CMS

## Intent
Redesign tannerjuby.me with the approved Topo Dark look on a private, structured Notion CMS read through the official API, with fresh pages after a Notion edit, a searchable cookbook with ingredient scaling and a cook mode, and every old URL still working. The redesign went live on `tannerjuby.me` on 2026-12-30 (PRs #3, #4, #5).

## Release note
The site has a new look and a rebuilt cookbook: search and filters, 1x/1.5x/2x/3x ingredient scaling, and a cook mode that keeps the phone awake. Edits in Notion show up within about a minute. Old recipe and project links still work.

## Major changes
- Topo Dark design (light and dark), with home, portfolio, resume and cookbook pages built from Notion databases (Mantine UI)
- Official Notion API with cached reads, a signed webhook and a manual refresh route; no per-visit Notion reads
- Cookbook search and filters, structured ingredients, scaling and cook mode
- 58 old recipe and project URLs redirect permanently; sitemap, robots, metadata and social images come from the databases; a parity script checks all 63 paths
- Legacy `react-notion-x` renderer, the unofficial client, 19 packages and the migration scripts removed; `main` protected

## Functional testing
1. Open `https://tannerjuby.me/`, a recipe, a project and `/resume` in light and dark and on a phone: new design, no console errors
2. Open `/pie-crust` and `/tanner-juby`: redirect to `/cookbook/pie-crust` and the home page; `/not-a-page` shows the new 404
3. Scale a recipe and turn on cook mode on a real phone: quantities update and the screen stays awake (not yet checked on a real device)
4. Add or edit a recipe in Notion: it shows on `/cookbook` within about a minute without a deploy (checked in production on 2026-12-30)
5. Run `pnpm parity https://tannerjuby.me`: 63 passed, 0 failed

## Notes
- Skips: planning was skipped for step 18 (developer's request); no skips in `config.yaml`.
- Not verified: CI never ran (a GitHub Actions incident held every run in the queue), so `Test Node.js 24` is not yet a required check; `pnpm build` never finished locally (Notion 429), the Vercel preview built in 38 s with its build cache, not comparable with the 7.7 min cold baseline; the Vercel rollback path; the real-device wake-lock check.
- Merged without CI on the owner's "merge"; production was checked right after (parity 63 of 63, manual route, webhook with a test recipe).
- Open and the owner's: retiring the old public Notion tree (R15 stays incomplete until then); Vercel Authentication on previews; the `www` redirect is a 307; `LICENSE` carries upstream's copyright line.
- 26 sanitized photos are kept on a private Notion page "Photo reserve"; the raw originals are only on the owner's computer.

Details: docs/plans/redesign/

---
## Commit log   (generated from git; stop reading here)
Start redesign: plan, URL baseline, canonical domain, ignore raw photos
---
Plan: rename CMS page, add Notion consolidation step
---
Step 1: design mockups for three directions, baseline screenshots ignored
---
Plan: record baseline build result
---
Step 1: Topo Dark v2 (moss background, Portfolio/Cookbook/Resume, adventure headline)
---
Plan: approve design, Notion-editable avatar and hero slideshow
---
Step 2: official Notion API layer (typed mappers, slugs, cached queries, tests)
---
Plan: expand/contract content model (Recipes, Ingredients, Portfolio Items, Resume Entries)
---
Content migration: ingredient parser, recipe page parser, plan builder (tested)
---
Content migration: resume parser, portfolio and resume migrated, plan updated
---
Content model v2: Ingredients catalog + Recipe Ingredients join, Featured checkbox, section pages; code follows
---
Catalog: merge Table salt into Salt
---
Catalog: bouillon is an implied alternative to broth
---
Catalog: fold texture/grade/colour variants into base ingredients, add Variant to recipe lines
---
Data layer: ingredients, recipe lines, resume, site settings; scaling math; Measure + ice variants
---
Adopt basic-sdlc in place of lite-sdd

Install basic-sdlc 0.2.0 (.opencode/ agents, commands, skills and .sdlc/ packs,
templates, config). Enabled packs: karpathy, ponytail, tdd, react, security,
nextjs, notion (core is always on). Check commands are the existing pnpm
scripts; reviewers use a different model family than the implementer. Per-person
model config (.opencode/opencode.json) and config.local.yaml are gitignored.

Remove the lite-sdd pieces: the /plan command and docs/agents/*. Their rules
now live in the packs. oxfmt ignores .sdlc, .opencode and docs/plans so
installed files and plan documents are not reformatted.
---
Add the redesign plan: intent, survey, design, spec, master plan, discovery

Retrospective plan written from the planning conversation, in basic-sdlc's
format: 14-step master plan (steps 1 to 5 done, with step records), spec R1 to
R16, and 12 discovery notes (Notion API and cost, caching and delivery, CMS
architecture, ingredient content model, migration playbook, code architecture,
design direction, privacy, SDLC adoption, open questions, decision log).
Replaces docs/plans/site-redesign.md. Documents are marked pending review.
---
AGENTS.md: point at basic-sdlc, the redesign plan and project context

Describe how we work (gated SDLC, no commits without review, add rules to
basic-sdlc packs too), the Notion CMS and caching model, privacy rules for
photos and the token, the project map and the testing notes.
---
Step 6: Mantine foundation (TDD)

Add Mantine 9 with a Topo Dark/light theme, the Vitest component-test setup,
and an app/(site)/ route group that loads Mantine only for new pages. Legacy
pages are unchanged.

**Mantine and theme:**
- lib/theme/theme.ts: createTheme with the mockup colours (moss dark, mint, cyan, ember), Space Grotesk and JetBrains Mono via next/font.
- app/(site)/layout.tsx and components/templates/SiteProviders: ColorSchemeScript, MantineProvider and a colour scheme manager that shares next-themes' `theme` key (maps `system` to `auto`), safe on the server and with blocked storage.
- app/(site)/theme-check: noindex check page, deleted in step 7.

**Tooling:**
- postcss.config.cjs, optimizePackageImports, sass, vitest.config.ts, vitest.setup.ts, test-utils/render.tsx; `test:components` added to `pnpm test`.
- components/shared/primitives/SectionHeading: first component in the folder layout, with its test.
- AGENTS.md: Mantine, style-prop and folder conventions; Vitest testing notes.

**Verification:**
- pnpm build before changes → passes, 69 pages, 2 min 36 s
- pnpm test → exit 0; 86 node:test and 8 Vitest tests pass; typecheck, lint and format clean
- pnpm build → exit 0, 70 pages (69 plus /theme-check), 7.3 min
- built HTML for / and /resume → 0 Mantine markers; legacy files unchanged

**Deviations/findings:**
- Mantine 9.9.2, not 9.9.3: pnpm minimumReleaseAge blocks releases under 24 h.
- Initial colour scheme follows the visitor's system setting, not dark (developer ruling); spec R1 and the step plan reworded.
- Extra SiteProviders client component for MantineProvider; sass pinned to 1.x; Mantine default spacing kept (the mockup has no spacing scale).
- pnpm-workspace.yaml entry for @parcel/watcher kept: removing it fails pnpm install (ERR_PNPM_IGNORED_BUILDS).
- Review fixes: dropped @vitejs/plugin-react, removed the light gray palette, added the system/auto mapping, the server guard and a stored-dark test.
- Known: the guard on the manager's set() has no test (its only effect is a console.warn). Legacy Notion body font may override headings on /theme-check; check by eye.
---
Plan: adopt Mantine, renumber steps, approve the plan documents

Record the owner's decision to build the UI on Mantine and make step 6 the
Mantine foundation, with the old step 6 (shell and home page) now step 7 as a
draft. Steps 7 to 14 become 8 to 15; cross-references in the discovery notes
and step records are updated.

**Plan documents:**
- design.md: Mantine decision and rules; intent.md and design.md approved 2026-12-29.
- discovery/component-library.md: evidence, options and consequences; index updated.
- steps/07-shell-and-home-page.md: draft plan, not approved.

**basic-sdlc:**
- Enable the new `mantine` pack (mantine-first, style-props-then-scss-modules, atomic-component-folders) and vendor it with the updated config and manifest.
- sdlc-implement-loop: blocking findings go to the implementer first; Disputes still unresolved after the correction cap stop the loop and come to the developer as grill-style questions. Step template Disputes line updated to match.
---
Step 7: Shell and home page (TDD)

Add the Mantine site shell and the Notion-driven home page under app/(site), and remove the old home route and the theme-check page.

**Shell and home (app/(site), components/):**
- SiteShell with skip link, SiteHeader (Portfolio / Cookbook / Resume, mobile menu), SiteFooter and a ThemeToggle with a centred inline SVG icon.
- app/(site)/page.tsx is a thin server page (revalidate 1800) reading Site Settings and Featured recipes and portfolio items; Hero, FeaturedWork, FeaturedRecipes and ResumeCard are server components.
- HeroSlideshow: 0 images plain, 1 static, 2+ loop every 6 s; pauses on hover, focus and a pause control; no auto-advance under reduced motion; clickable slide indicators that restart the timer; vertical overlay gradient.
- LinkCard, LinkAnchor and LinkButton are small client leaves that pass next/link to Mantine; app/(site)/error.tsx renders SiteError inside the shell.
- lib/home (slideshow state, featured selection) and getPagePath in lib/notion/slug.ts are pure functions with node:test.

**Verification:**
- pnpm test (typecheck, lint, format, node:test, Vitest) → pass: 99 unit tests, 39 component tests in 15 files
- pnpm build (after review round 1) → pass, 69/69 pages, / revalidates every 30m; not re-run after the later indicator, toggle and gradient edits
- rule check (no raw div/span/a/img or style= in new files; every component folder has a test and index.ts) → pass
- reviews (GPT-6 Luna): no unresolved findings after two rounds

**Deviations/findings:**
- next.config.js allows the prod-files-secure.s3.us-west-2.amazonaws.com image host (matches the real signed URLs; not in the plan)
- Avatar fallback is a Mantine Avatar with "TJ" initials, not a bundled placeholder file; brand and footer name are hardcoded to match the mockup
- Added at review: getPagePath, the Link* primitives, error.tsx and SiteError; loading-state dispute accepted (page is prerendered)
- Added at the developer's request: slide indicators, vertical gradient, no hero border, SVG toggle icon
- Known issue, deferred to step 8: signed Notion image URLs in cached pages can expire before revalidation, so images can break after a quiet period or deploy; planned fix is a stable image route
- Not done: baseline-screenshot comparison of legacy pages
---
Step 8: Block renderer and image pipeline (TDD)

Render page bodies from Notion blocks with our own Mantine renderer, and serve images by a stable signed path so no cached page holds a signed Notion URL (fixes step 7's known issue).

**Blocks (lib/notion, components/modules/blocks):**
- blocks.ts: fetchPageBody (recursive, paginated) and mapBlocks to a typed tree; cached getRecipeBody and getPortfolioBody
- BlockRenderer, RichText, ImageBlock, BookmarkBlock; empty containers render nothing; unsupported blocks render nothing and log their type only
- dev-only /body-check page lists all 58 bodies

**Images (app/media, lib/notion):**
- media.ts: HMAC-SHA256 block-id signature keyed from NOTION_TOKEN, constant-time verify, verify before any Notion call
- /media/block/[id]/[sig] and /media/site/[...target] stream the image from a fresh signed URL; host allowlist, no redirects, 10 s timeout, 20 MB cap, inline only for image types
- home images use /media/site/...; S3 remotePattern removed

**Verification:**
- pnpm test -> pass (131 unit, 71 component)
- pnpm build -> pass, 70/70 pages; no X-Amz or amazonaws in the / HTML
- 18 single-change mutations of the media routes each turned a route test red

**Deviations/findings:**
- routes answer 200 with bytes, not 307: the image optimizer does not follow redirects for local paths
- one Notion request per optimizer-cache miss is the developer-approved narrowing of R5 (accepted dispute)
- home and site settings revalidate hourly; invalidation on edit comes with the webhooks in step 13
- route tests were written after the routes; red evidence is the mutation table in the step log
- not checked: file blocks live, the one-hour expiry, a browser pass
---
Step 9: Portfolio index and project pages (TDD)

Add the portfolio index with search and type/tag filters, and a page per project rendered from its Notion body, at the permanent nested URLs /portfolio and /portfolio/<slug>. Remove the step 8 body-check page.

**Portfolio (app/(site)/portfolio, components/modules/portfolio, lib/portfolio):**
- filterItems (text over title, summary, project, timeline, tags; types any-of, tags all-of), tagCounts, findProject, readFilters/writeFilters with bounded, validated query values, safeProjectUrl (https only, no credentials)
- /portfolio is a static server page; the client PortfolioIndex keeps filters in the URL (q, type, tag) inside Suspense so Back, Forward and shared links work
- /portfolio/[slug]: generateStaticParams, revalidate 3600, body through BlockRenderer, "Open project" only for https project URLs
- getProjectPath and portfolioIndexPath in lib/notion/slug.ts; FeaturedWork and the header use them

**Verification:**
- pnpm test -> pass (150 unit, 95 component)
- pnpm build -> pass, 81/81 pages (before the reverted 404 attempt; next.config.js is unchanged from the committed version)
- production server: /portfolio and all 12 /portfolio/<slug> return 200; legacy root URLs, /cookbook, /resume return 200; /blog 308; no X-Amz or amazonaws in project or home HTML

**Deviations/findings:**
- an unknown project slug returns HTTP 200 with the 404 page and noindex (soft 404), like legacy unknown URLs: the root app/loading.tsx streams the status before notFound() resolves; a metadata-level notFound() with htmlLimitedBots did not fix it and was reverted; the developer accepted it until step 14
- nested URLs are permanent; step 14 adds permanent redirects from the old root slugs (master-plan.md step 14 note)
- SiteHeader (step 7) now uses portfolioIndexPath
- not checked: filter interactions in a real browser; no rebuild after the 404 revert
---
Step 10: Resume page (TDD)

Rebuild /resume from the CMS in the Topo Dark layout with the same content as the old page: Profile, Skills, Experience with each job's bullets, Education, a PDF link, and phone and email only when set.

**Resume (app/(site)/resume, components/modules/resume, lib/resume):**
- formatPeriod, entryMeta, splitEntries: dates parsed from the ISO string (no timezone shift), checked under four TZ values; lines match the live page ("Dark Corner Solutions | Denver, CO | August 2023 – November 2026")
- getResumeEntryBody: cached body per work entry (tag notion-resume, 1 hour); bullets render through BlockRenderer
- side column with avatar, title, contact and Download PDF; main column in the old order; parts omitted when empty or unsafe; stacks on a phone
- lib/safe-url.ts (https only, no credentials) moved out of portfolio and used for the PDF, GitHub and LinkedIn links; resumePath used by the header and the home resume card

**Verification:**
- pnpm test -> pass (160 unit, 106 component)
- pnpm build -> pass, 81/81 pages (a first attempt failed on a transient Notion read in the legacy route; retry passed)
- production server: /resume, /, /portfolio, /portfolio/burnout, /cookbook return 200, /blog 308; no X-Amz or amazonaws in /resume
- parity with tannerjuby.me/resume: title, 861-character Profile, 6 skill groups with 35 items, 3 job lines and periods, every experience line including the 16 bullets, education, phone, email, PDF link all match

**Deviations/findings:**
- name comes from the site config (author), not Site Settings; the period sits inside the Company | Location | Period line, not a separate column; education entries fetch no body
- known gap from step 8, not fixed here: link validation for body text accepts https URLs with credentials
- phone and email stay public as on the live page; the owner can clear them in Site Settings
- not checked: a browser pass (mobile, light and dark, keyboard)
---
Step 11: Cookbook index with search and filters (TDD)

Add /cookbook: all published recipes with instant search over title, overview, tags and ingredient names, multi-tag filtering, and the state in the URL (?q=pasta&tag=Dinner) so Back, Forward and shared links work.

**Cookbook (app/(site)/cookbook, components/modules/cookbook, lib/cookbook, lib/filters):**
- filterRecipes (every word must match, case and diacritics ignored, ingredient names and aliases included; tags narrow), readFilters/writeFilters with bounds (q 100 characters, 8 tags, unknown tags and malformed encoding ignored), tagCounts
- the server builds the card props and each recipe's search text, so no ingredient ids, recipe lines, source or cover URLs reach the client
- static /cookbook page (revalidate 3600) with the full unfiltered list in the HTML; client CookbookIndex keeps filters in the URL inside Suspense; labelled tag chip group with counts, aria-live count, clear button, empty state
- shared filter helpers extracted to lib/filters (tag counts, known-value picker, bounded query reader); the portfolio now uses them with unchanged behaviour and tests
- getRecipePath and cookbookPath in lib/notion/slug.ts; the header and the home cookbook section use them; presets are tags (Sourdough, Dinner, Dessert, Mama Juby)

**Verification:**
- pnpm test -> pass (183 unit, 120 component)
- pnpm build -> pass, 81/81 pages (run before the shared-helper extraction)
- production server: /cookbook, query and malformed query 200; all 46 recipe links 200; no X-Amz, amazonaws, Ingredient lines, sourceUrl or coverUrl in the page or payload

**Deviations/findings:**
- cards link to the legacy root recipe URLs until step 12 flips getRecipePath to /cookbook/<slug>
- no sort, "match any" or keyboard shortcut; presets from Notion views stay a parked idea
- the legacy [pageId] static params still list /cookbook, /portfolio and /resume, so the build manifest records them with revalidate 10; on next start the new pages serve with s-maxage=3600 and do not flip back; to be confirmed on a Vercel preview before step 14
- not checked: a browser pass; no rebuild after the filter-helper extraction
---
Step 12: Recipe page with scaling and cook mode (TDD)

Add a page for every recipe at /cookbook/<slug>: ingredients grouped by section with a 1x/1.5x/2x/3x scale control, the instructions from the Notion page body, source and time facts, and a cook mode that keeps the screen awake. Cookbook cards and the home featured recipes link to the new pages.

**Recipe page (app/(site)/cookbook/[slug], components/modules/recipe, lib/recipes):**
- static params for all 46 recipes (revalidate 3600, dynamicParams); an unknown slug shows the 404 page
- display.ts builds each displayed line on top of the unchanged scaling library (alternatives shown as "or", to-taste lines never accented, notes tidied from ";" to ","), and passes the browser only what scaling needs: no ingredient, line or other recipe ids, no source or cover URLs
- RecipeIngredients (client): Mantine SegmentedControl, grouped lists, scaled servings, the "times and pan sizes don't scale" note; RecipePage (server): title, tags linking to /cookbook?tag=, time, https-only Source link, body through BlockRenderer
- wake-lock.ts controller (off, unsupported, on, waiting, error): re-acquires when the tab is visible again, releases on switch-off and unmount, shows a visible message when refused; CookMode (client) with aria-live announcements
- getRecipePath now returns /cookbook/<slug>; site-owned page ids are excluded from the legacy catch-all's static params

**Verification:**
- pnpm test -> pass (214 unit, 145 component)
- pnpm build -> pass, 127/127 pages after a clean .next; cookbook, portfolio and resume prerender as the new pages (manifest srcRoute is the route itself, revalidate 3600)
- production server: all 46 /cookbook/<slug> pages 200, all card links 200, old root URLs 200; no ids, X-Amz or amazonaws in recipe pages or their props
- live audit: 582 lines x 4 scales (2,328 renders): no empty, NaN, undefined, doubled-comma or semicolon text

**Deviations/findings:**
- one-line edit to legacy app/[pageId]/page.tsx: the legacy prerender could overwrite /cookbook, /portfolio and /resume in the build (nondeterministic); step 14 deletes the route
- scale state lives in the client component because servings scale too; RecipeFact (two uses) and formatMinutes are small extras; the sticky bar has no z-index (Mantine has no style prop for it), layering unchecked
- the live banana bread page differs in expected ways ("g" instead of "grams", alternatives as separate "or" rows, no "approx."); one Notion note ("peeled; mashed; very; ripe") still reads oddly and needs a content fix
- not checked: a browser pass; the real-device wake-lock check needs a Vercel preview over https
---
Step 13: Visual polish (TDD)

Readable muted text in light mode, visible chips in dark mode, a deliberate green/orange/cyan balance, topographic contour backgrounds with place captions and named pins, a working RSS feed, cover and emoji tiles on cards, a Type filter for recipes like the portfolio's, one page header and width across pages, a sticky header with content fading under it, and a table of contents on project pages.

**Colour and type (lib/theme):**
- tokens.ts holds the decisions: muted text #4a6358 (5.8:1 on the light page), dark chips with lighter fills (green 1.84:1, cyan 1.78:1, ember 1.63:1 against the card) and solid mint when selected; a contrast test computes WCAG ratios from the tokens; photos at 0.88 opacity
- accent roles: green primary, orange secondary (shared bordered OutLinkButton for Open project, Source, Download PDF; active-filter count), cyan tertiary (body links, types); ingredient amounts accented and bold at every scale
- PageHeader (one h1 size and one sub heading size) on every inner page and PageContainer (one fixed content width); the cookbook eyebrow is removed
- ThemeToggle has a fixed accessible label (fixes a hydration warning for visitors with a stored theme, from step 7)
- sticky header (--site-header-height) with a page-coloured background that fades along its bottom edge; the recipe yield bar sticks below it; anchors and the skip-link target keep a scroll margin
- the search box and Tags picker are two equal minmax(0, 1fr) columns on both index pages

**Topography (public/topo, TopoBackground, lib/topo, scripts/topo):**
- six real-terrain contour SVGs (Berthoud Pass, Loveland, Winter Park, Park Range, Snowy Range, Black Hills) as a fixed full-page layer plus a hero layer, and 16 generated card tiles picked per slug, clipped to their cover boxes; /topo files cached for a week
- each map has a place caption (name and coordinates) and a companion pins SVG with 3 to 5 named features (USGS GNIS and Wikidata, verified against the terrain tiles within 60 m; text outlined at generation time), drawn with the same mask as the contours; pins and captions at 0.125 opacity (a test keeps muted text at 4.5:1 or more under a label crossing)
- Black Hills map on the recipe pages; "THE CABIN" pin at a developer-chosen display position (no address stored; a one-off script, with validation and tests, and a test that no street name appears in the repo)

**Covers, emoji, types, contents (CardCover, EmojiTile, CoverBanner, lib/covers, app/media/page, lib/cookbook, lib/notion/headings, ProjectToc):**
- Notion-hosted page covers via a signed /media/page route (id validated, signature first, bounded fetch, external covers refused); banners only when a cover exists; topic emoji tiles for recipes and an emoji tile beside the recipe title without a cover; topo tiles with an initial for projects
- recipes get a fixed Type list (Breakfast, Lunch, Dinner, Side, Appetizer, Soup, Dessert, Bread, Snack, Drink; unknown options appended): search, a Tags picker and type chips like the portfolio, URL state type and tag; chips link to the filtered cookbook
- every heading in a page body gets a stable, unique, length-bounded id; project pages with 3 or more headings show a sticky "On this page" list on the right (hidden on phones) with the current section highlighted from the real header height

**RSS (app/feed, app/(site)/subscribe):**
- /feed keeps its URL and lists the 46 recipes and 12 projects with tannerjuby.me links; /subscribe explains RSS; the footer links to it

**CMS (Notion, through the owner's connector):**
- added a Type multi-select to Recipes and set it on all 46 recipes; the tags Dinner, Breakfast, Side, Dessert and Soup were removed from Tags; the previous tags are saved in docs/plans/redesign/steps/13-recipes-tags-before.json

**Verification:**
- pnpm test -> pass (311 unit, 271 component), lint and format clean
- pnpm build -> pass, 128/128 pages after the final change; cookbook, portfolio and resume prerender as the new pages
- production server: all routes 200, /feed 58 items and no tannerjuby.com, /media/page bad requests 404, no X-Amz or amazonaws, /topo cache header set, pins regenerate byte for byte; no file under public/ has EXIF or GPS; the street name and the real coordinates appear nowhere in the repo or its history
- browser checks of the home page, cookbook, portfolio, recipe and project pages in light and dark

**Deviations/findings:**
- one legacy file replaced: app/feed/route.ts (same URL, correct content); steps renumbered (content pipeline 14, cutover 15, clean-up 16) with four code comments; the options page, its terrain SVGs and the generators are included as design documentation and tooling (devDependencies fontkit and @fontsource/jetbrains-mono)
- placeholder sub headings for the portfolio and subscribe pages are for the owner to edit
- project tiles spilled out of the cover box in the first build, found in a browser check and fixed
- the cabin pin position is a developer-chosen display position; a reviewer note that the script was truncated and rewritten is logged
- not done: the migration of the old page covers (gated on a contact-sheet review); not checked: photo covers live, keyboard focus and phone width on the new controls, light-mode screenshots of some pages
---
Step 14: Content pipeline (TDD)

Notion edits reach the site without a deploy: a signed webhook route expires the cache tag of the changed data source, and a bearer-protected manual route covers a missed event.

**Webhook (lib/notion/webhook.ts, app/api/revalidate/notion):**
- tagsForEvent maps an event's data source to notion-recipes, notion-portfolio, notion-resume or notion-site; an event it cannot place expires everything
- POST verifies X-Notion-Signature over the raw body (SDK verifyWebhookSignature), answers the unsigned handshake, fails closed with 503 when the secret is unset, 401 on a bad signature, 413 over 64 KiB (checked before any signature work), and calls revalidateTag(tag, { expire: 0 }) once per unique tag

**Manual route (app/api/revalidate):**
- POST with Authorization: Bearer REVALIDATE_SECRET, compared in constant time (both sides hashed); optional ?tag=recipes|portfolio|resume|site (400 for others); 503 when the secret is unset; never accepted in the URL

**CI and docs:**
- .github/workflows/build.yml runs on pull requests and pushes to main, and now runs pnpm build with NOTION_TOKEN from a repository secret
- .env.example documents NOTION_WEBHOOK_SECRET and REVALIDATE_SECRET; caching-and-delivery.md records the 1 h site-settings fallback, the handshake and the event-to-tag mapping

**Verification:**
- pnpm test (typecheck, lint, format, 316 unit, 291 component) -> pass
- new unit and route tests failed first (module not found; no size cap), then passed
- pnpm build -> NOT verified: Notion returned 429 while prerendering /cookbook/[slug]
- preview check (webhook delivery on the Free plan, edit shows without redeploy) -> not yet done

**Deviations/findings:**
- Accepted Dispute: the handshake token is logged while NOTION_WEBHOOK_SECRET is unset (core no-secret-leakage, nextjs secrets-stay-on-the-server); the developer ruled to keep it and rotate by re-creating the subscription (2026-12-30)
- Review fix: unbounded request body, now capped at 64 KiB
- Non-blocking: pushes to a branch with no pull request no longer run CI (as planned)
- Deferred to the owner: GitHub NOTION_TOKEN secret, Vercel secrets, Free-plan webhook check
---
Step 14: accept a signed handshake

Notion signs the subscription handshake with the verification token itself. The route only treated an unsigned body as a handshake, so with NOTION_WEBHOOK_SECRET unset it answered the real handshake with 503 and the token was never logged.

- while the secret is unset, a body with verification_token is answered 200 and logged, signed or not
- once the secret is set, a signed body is always verified and never logged

**Verification:**
- pnpm test -> pass (316 unit, 292 component); the new signed-handshake test failed first (503), then passed

**Deviations/findings:**
- Fix to commit 407522a: the handshake test only covered an unsigned body, which hid the bug until Notion's real request hit it
---
Header order Resume, Portfolio, Cookbook; plan production delivery in step 15

The header links now read Resume, Portfolio, Cookbook, and step 15 of the plan covers the production webhook and secrets, which were only noted in discovery.

**Header (components/modules/home/SiteHeader):**
- the desktop nav and the mobile menu share one list, now in the new order; a test checks the order in both and failed first

**Plan (docs/plans/redesign):**
- master-plan.md step 15: a separate production webhook subscription with its own Production-only NOTION_WEBHOOK_SECRET, Production secrets, the GitHub NOTION_TOKEN secret and first CI run, preview cleanup, and a production edit check and a build 429 check in Verify
- spec.md R1 and design.md: nav order updated; amendment notes added
- discovery/caching-and-delivery.md: Free-plan webhook delivery recorded as verified on 2026-12-30, with the signed-handshake and fixed-URL findings

**Verification:**
- pnpm test -> pass (316 unit, component suite incl. SiteHeader 5/5)
- header checked in a browser (light, dark, mobile) -> not yet done

**Deviations/findings:**
- Spec and plan edited after approval at the developer's request, each with an amendment note
- open-questions.md (developer's uncommitted edit, now stale on the Free-plan webhook line) left out
---
Step 15: Parity script and re-sync check (TDD)

pnpm parity <base-url> checks the 63 live paths and passes only a 200 or a permanent redirect to a 200. The re-sync check found no old page edited since the migration, so nothing was written to the CMS.

**Parity script (scripts/parity, docs/baseline/paths-extra.txt):**
- path list (paths.txt plus the four live paths it lacks), classifier, checker with an injected fetch, and a CLI that accepts only https or http://localhost and exits 1 on any failure
- fails on 404, 500, 302, 307, a loop, a redirect to another host or another redirect, an empty body and a timeout; four requests at a time, no retries

**Plan (master-plan.md, discovery notes):**
- old step 15 split into 15 (this), 16 (legacy features) and 17 (cutover); clean-up is now step 18; references updated
- migration-playbook.md records the re-sync check and that it is re-run at cutover

**Verification:**
- pnpm test -> pass (330 unit, 293 component)
- pnpm parity https://tannerjuby-me-git-redesign-v2-tanner-jubys-projects.vercel.app -> 63 passed, 0 failed of 63
- re-sync: 58 old pages, all last edited before 2026-12-28 23:25Z, none re-synced

**Deviations/findings:**
- Review: two security findings (second redirect not origin-checked; 127.0.0.1 and [::1] rejected) disputed by the implementer with a test and withdrawn by the reviewer
- The re-sync check covers recipes and projects only, and is re-run at cutover (step 17)
---
Step 16: Replace the legacy features (TDD)

Old root URLs now redirect, the sitemap, robots and metadata come from the databases, and the 404, error and loading pages no longer use legacy code.

**Redirects (lib/legacy-redirects.json, next.config.js):**
- 58 old recipe and project URLs answer 308 to /cookbook/<slug> or /portfolio/<slug>; /tanner-juby to /; the list is committed and a test keeps it equal to the baseline paths and in step with the slug function
- app/[pageId] and app/loading.tsx deleted; raw Notion-id URLs no longer resolve (accepted)

**Sitemap and robots (lib/sitemap, app/sitemap.xml, app/robots.txt):**
- sitemap from the cached getters: 5 static pages plus every published recipe and project with lastmod; rows without a slug skipped
- robots without the legacy Disallow lines, disallows /api/, no immutable on a dynamic route

**Metadata (lib/metadata, app/opengraph-image.tsx, every page):**
- canonical, Open Graph and a large Twitter card on every page; a Notion cover is the image when there is one, otherwise a generated site image (/opengraph-image)

**404, error, loading (components/templates/SiteNotFound, app/(site)/not-found.tsx, app/(site)/[...missing]):**
- unknown URLs get a Mantine 404 inside the site shell with a real 404 status; the root 404 and error pages are plain markup with no legacy imports

**Verification:**
- pnpm test -> pass (342 unit, 304 component)
- dev server: /pie-crust 308 to /cookbook/pie-crust, /does-not-exist 404, og:image and twitter:image on /, /subscribe, /resume, /cookbook, /portfolio, one recipe and one project
- pnpm build -> not verified locally (Notion 429); Vercel preview to confirm
- parity script, sitemap and 404 status on the preview -> not yet done

**Deviations/findings:**
- Review fix: pages that set their own openGraph lost the site image; fixed with a fallback in buildPageMetadata and the root layout
- Recipe-page metadata, sitemap and robots tests were proven by breaking the code and restoring it
- The plain error pages carry a little inline styling and copy beyond the plan (advisory)
- components/Page404, ErrorPage, Loading and getPagePath are now unused; they are deleted in step 17
---
Step 17: Remove the legacy renderer and its dependencies (TDD)

Delete the react-notion-x pages, the unofficial-API helpers, the search and social-image routes and their styles, trim config and site.config.ts to the fields still read, and drop 19 packages (96 in the lockfile). A guard test fails if a legacy import, deleted module, package or config field returns.

**Removed:**
- 48 files: the Notion-page components, about 20 lib helpers (notion, notion-api, get-site-map, resolve-notion-page, page-metadata and others), app/api/search-notion, app/api/social-image, styles/notion.css, styles/prism-theme.css, components/styles.module.css
- packages: notion-client, react-notion-x, notion-utils, notion-types, react-tweet, react-body-classname, react-use, classnames, expiry-map, p-map, p-memoize, ky, lqip-modern, @keyvhq/*, katex, prismjs (+ types) and the deps:* scripts; sharp stays

**Trimmed:**
- lib/config.ts, lib/site-config.ts and site.config.ts keep only what live code reads; .env.example drops the Redis, Twitter and legacy Notion URL variables; app/layout.tsx and app/providers.tsx drop the legacy CSS and bootstrap imports

**Verification:**
- pnpm test -> pass (349 unit, 304 component); pnpm install --frozen-lockfile clean
- guard test failed first (6 of 7), then passed; its .env.example and data-source-id checks proven by breaking the input
- dev server: pages 200, /pie-crust 308, /nope 404, no log errors
- pnpm build -> not verified locally (Notion 429); Vercel preview to confirm, with build time

**Deviations/findings:**
- next.config.js remotePatterns: only the twimg hosts removed; unsplash, Notion and S3 hosts kept
- styles/global.css left unchanged; AGENTS.md, readme and scripts/content-migration are step 18
- Part B (production runbook) follows in separate commits; this step is marked done at this commit
- Review: two reviewer claims (config.ts unchanged; guard regex misses import forms) were wrong and disproved; two fair points fixed
---
Redesign tannerjuby.me: Topo Dark on a structured Notion CMS (#3)

Redesign tannerjuby.me: Topo Dark on a structured Notion CMS
---
Step 17: record the production cutover

The redesign is live on tannerjuby.me: parity 63 of 63, the manual route and the production webhook verified, and a test recipe appeared and disappeared within about a minute.

**Recorded (docs only):**
- step 17 log: preview and production check results, the 38 s preview build with its caveat, the merge as PR #3 while GitHub Actions was down, the branch protection on main, the production webhook and its end-to-end test
- master-plan.md session log: steps 14 to 17 built and live

**Follow-ups for the owner:**
- fix or wait out GitHub Actions, then require the Test Node.js 24 check on main
- decide Vercel Authentication on previews; make the www redirect permanent if wanted
- the Free-plan webhooks line in discovery/open-questions.md is stale (that file holds the owner's uncommitted edit and is not part of this commit)
---
Merge pull request #4 from TannerJuby1/docs/step-17-cutover-record

Step 17: record the production cutover
---
Step 18: Contract and clean-up

The migration scaffolding is gone: the one-off scripts, the open-questions list, the starter README and the legacy lines in AGENTS.md. The Notion contract phase ran with it: the Legacy columns were dropped and the unused photos were put in a private reserve.

**Repo:**
- scripts/content-migration/ deleted (10 files) with its test:unit entries; discovery/open-questions.md deleted and its references in spec.md, design.md, discovery/README.md and decision-log.md fixed
- AGENTS.md describes the live site (routes, redirect list, sitemap and metadata, parity script, go-live and webhook URL); readme.md is a short README for this site with the fork credit and the MIT licence kept
- the git-ignored baseline screenshots (25 MB) deleted locally; paths.txt, paths-extra.txt and sitemap.live.xml kept

**Notion (done on the owner's go, recorded in the step log):**
- 26 sanitized photos (no EXIF or GPS) saved on a private page "Photo reserve (hero image candidates)" so the photos not used as hero images survive retiring the old tree
- Legacy ID dropped from Recipes, Portfolio Items and Recipe Ingredients, Legacy key from Ingredients; no code read them

**Verification:**
- pnpm test -> pass (307 unit, 304 component); git grep for content-migration, open-questions and Legacy ID in code, AGENTS.md, readme.md and package.json -> no match
- after the column drops: pnpm parity https://tannerjuby.me -> 63 passed, 0 failed; /cookbook lists 46 recipes; a recipe still shows its ingredients

**Deviations/findings:**
- Planning was skipped at the developer's request (thin plan)
- Not done, the owner's: retiring the old public Notion tree after confirming production
- LICENSE still carries upstream's copyright line (MIT requires it); the owner may add their own below it
- The unused-file scan could not see components only tests import; nothing was removed on that basis
---
Step 18: Contract and clean-up (#5)

Step 18: Contract and clean-up
