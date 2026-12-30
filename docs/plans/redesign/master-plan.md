---
kind: story
branch: redesign/v2
story_id:
epic:
epic_step:
skip: []
---
# MasterPlan: redesign
Status: done (live on tannerjuby.me since 2026-12-30; open: retire the old Notion tree, CI required check, real-device wake-lock check)

> Renumbered 2026-12-30: old step 15 (cutover) was split into steps 15, 16 and 17, so the clean-up is now step 18. Step plans, logs and commit messages written before this date use the old numbers.
>
> Renumbered 2026-12-29: step 13 (visual polish) was inserted, so the content pipeline is now step 14, the cutover step 15 and the clean-up step 16. Step plans, logs and commit messages written before this date use the old numbers (13, 14, 15).

## Summary
Redesign tannerjuby.me with the approved Topo Dark look on a private, structured Notion CMS read through the official API, with webhook-fresh pages, cookbook search and filters, ingredient scaling and a cook mode. This is epic-sized (18 steps). It is kept as one plan because `/sdlc-plan-epic` does not exist; the phases below are where it would split into stories.

## Goals and non-negotiables
- Notion stays the CMS; a new row in Recipes or Portfolio Items is a new page; no per-visit Notion calls; official API only.
- Every previously published URL keeps working; canonical domain `tannerjuby.me`.
- The live site and the legacy Notion tree are not edited or moved until cutover.
- Nothing is committed, pushed or deployed without the owner's review.
- Free tiers only; no secrets in the repo; no GPS or personal photos published.

## Steps
Marks: ☐ not planned yet · 📝 step plan approved (ready to build) · ✅ done (committed)

### Phase A: foundations (done before this plan was formalized; records are retrospective)
1. ✅ **Housekeeping and baseline**  (requirements: R4, R14)
   - Change: branch `redesign/v2`, domain fixed to `tannerjuby.me`, live URL baseline (59 paths + 4 verified live), photos sanitized and moved out of `public/`, private Notion CMS created.
   - Verify: `pnpm test` passes; baseline `pnpm build` passes (69 pages in 4.0 min); `docs/baseline/paths.txt` exists; no GPS in `source-photos/web/`.
2. ✅ **Design direction approved**  (requirements: R1)
   - Change: three mockup directions rendered; owner chose Topo Dark with the moss background (`docs/design/index.html`).
   - Verify: owner sign-off in the conversation.
3. ✅ **Official-API read layer**  (requirements: R3, R4, R5)
   - Change: `lib/notion/` (client pinned to 2026-12-01, schema-tolerant queries, mappers, tagged cached getters), config ids, slug module.
   - Verify: unit tests; the 58 database titles produce exactly the live slugs.
4. ✅ **Structured content model and migration**  (requirements: R3, R9, R13)
   - Change: new databases (Recipes, Ingredients catalog, Recipe Ingredients, Portfolio Items, Resume Entries, Skill Groups, Site Settings fields); one-off migration (`scripts/content-migration/`) of 46 recipes, 12 portfolio items, resume; catalog rules decided with the owner.
   - Verify: audit through the site's read path: 46 recipes, 210 ingredients, 582 lines, 12 items, 4 entries, 6 skill groups; every line links to one recipe and one ingredient; slugs match live.
5. ✅ **Recipe data layer and scaling**  (requirements: R9, R10, R13)
   - Change: `lib/recipes/` (join, grouping, ingredient families, `describeLine`/`lineText`), readers for ingredients, lines, resume and site settings.
   - Verify: 86 unit tests; all 582 lines described at 1, 1.5, 2 and 3x with no broken output.

### Phase B: pages as vertical slices (each is reviewable in a browser)
6. ✅ **Mantine foundation**  (requirements: R1, R16)
   - Change: run `pnpm build` on the current branch first; install Mantine, PostCSS preset and SCSS; Vitest and Testing Library with a custom render; Topo Dark theme (`createTheme`, fonts via `next/font`); route group `app/(site)/` with `MantineProvider` and `ColorSchemeScript`; shared color-scheme preference with the legacy pages; the `mantine` pack rules enabled; a throwaway theme-check page.
   - Verify: `pnpm test` passes with a Vitest run; baseline and after builds pass; legacy pages look the same as the baseline screenshots (no Mantine CSS leak); theme-check page renders in dark and light.
7. ✅ **Shell and home page**  (requirements: R1, R2, R14, R16)
   - Change: nav, footer and theme toggle built from Mantine components; remove the theme-check page; home reading Site Settings (hero slideshow, avatar, featured items); avatar and hero through `next/image`.
   - Verify: browser check desktop/mobile, light/dark, keyboard, no console errors; legacy pages unchanged; editing the headline in Notion changes the page after revalidation; hero with 1 and with 3 images.
8. ✅ **Block renderer and image pipeline**  (requirements: R5, R14)
   - Change: render every block type in use (text, headings, bulleted and numbered lists, bookmark, image, file, divider, rich-text links); Notion images via `next/image`; unknown blocks logged and shown safely.
   - Verify: tests on block fixtures; render every migrated page body; images show with no stale URLs after an hour.
9. ✅ **Portfolio index and project pages**  (requirements: R7, R3)
   - Change: index with search and type/tag filters; project pages from page bodies; "Open project" button.
   - Verify: browser check; `Published` off hides a page; all 12 slugs resolve.
10. ✅ **Resume page**  (requirements: R12)
   - Change: resume layout from Resume Entries, Skill Groups, Site Settings; PDF link; phone only when set.
   - Verify: content matches the old resume page entry for entry.
11. ✅ **Cookbook index with search and filters**  (requirements: R8, R3)
    - Change: instant client-side search and multi-tag filter with URL state; presets (decision pending); empty state.
    - Verify: filter-logic tests; browser check including back/forward and a shared URL.
12. ✅ **Recipe page: scaling and cook mode**  (requirements: R9, R10, R11, R13)
    - Change: ingredient sections, 1x/1.5x/2x/3x control, cook mode with Wake Lock and indicator, source link and times.
    - Verify: scaling already tested; wake lock re-acquire logic tested; real-device check that the screen stays awake.

### Phase B2: visual polish (inserted 2026-12-29 at the developer's request, after the page slices)
13. ✅ **Visual polish**  (requirements: R1, R2, R16)
    - Change: light-mode hero text contrast; visible chips in dark mode; orange as the secondary and blue as the tertiary accent; subtle topographic contour lines in page and card backgrounds; a readable RSS feed (and correct domain); page covers and emoji icons on recipe and project cards and headers (migrated from the old pages, with a topic-emoji and topo-pattern fallback). Options and decisions: `steps/13-visual-polish.md` and `docs/design/step13-options.html`.
    - Verify: contrast ratios measured; browser check in light and dark on mobile and desktop; no new console errors; every cover served through the stable image path with no EXIF; the feed validates and renders in a browser.

### Phase C: delivery
14. ✅ **Content pipeline**  (requirements: R5, R6)
    - Change: signed webhook route, tag revalidation with `expire: 0`, manual secret route, 1 h fallback; CI runs `pnpm test` and `pnpm build` on pull requests.
    - Verify: signature tests; on a preview, add a test recipe in Notion and see it within about a minute with no redeploy; confirm Free-plan webhook delivery.

### Phase D: cutover and contract
15. ✅ **Re-sync and parity script**  (requirements: R4)
    - Change: re-sync edits made to the old pages since the first migration (delete and recreate lines per recipe, through the owner's Notion connector; no write token goes into the repo); a parity script in `scripts/` that requests every path in `docs/baseline/paths.txt` plus the four unlisted live paths against a base URL and reports status, redirect target and content length.
    - Verify: data audit through the site's read path (46 recipes, 12 projects, relations, slugs); parity script unit tests; the script run against the current preview shows what answers today (the baseline for steps 16 and 17).
16. ✅ **Replace the legacy features**  (requirements: R4, R16)
    - Change: sitemap built from the databases (home, index pages, `/subscribe`, every `/cookbook/<slug>` and `/portfolio/<slug>`); robots without legacy routes; canonical URL and Open Graph and Twitter metadata, with a social image built from the databases, on every page; new 404, error and loading pages without legacy code; root slug URLs answer with a permanent redirect to their nested URLs (`/portfolio/<slug>`, and for recipes `/cookbook/<slug>`), and `/tanner-juby` redirects home, replacing the legacy `app/[pageId]` route.
    - Verify: all 63 baseline paths resolve against the preview (200 or a permanent redirect to a 200) with the parity script; sitemap lists every published page and no unpublished one; a shared link shows a social image; a missing page shows the new 404; no console errors.
17. ✅ **Cutover and legacy removal**  (requirements: R4, R15, R16)
    - Change: remove react-notion-x, the unofficial client and every legacy file, style and dependency (including the `site.config.ts` fields and `lib/config.ts` imports that only served them); deploy to `tannerjuby.me` with the owner's approval. Production delivery: a separate Notion webhook subscription for `https://tannerjuby.me/api/revalidate/notion` (a verified subscription's URL cannot be edited) with its own Production-only `NOTION_WEBHOOK_SECRET` (handshake first, secret unset; the preview's token is scoped to Preview only), `REVALIDATE_SECRET` and `NOTION_TOKEN` set for Production, the GitHub Actions `NOTION_TOKEN` secret in place and the first pull-request CI run checked, the preview subscription deleted afterwards, and Vercel Authentication on previews decided.
    - Verify: all 63 baseline paths resolve against production; `pnpm build` is faster than the 7.7 min baseline; no `notion-client` import remains; on production the manual route answers 401/200 as designed, and a test recipe added in Notion appears within about a minute (then deleted); the first production build is checked for a Notion 429, with static generation throttled if it hits one.
18. ✅ **Contract and clean-up**  (requirements: R15)  [mechanical]
    - Change: owner retires the old public Notion tree (after confirming production); drop `Legacy ID` columns; delete `scripts/content-migration/`, baseline screenshots and unused files; update readme, `.env.example` and `AGENTS.md`.
    - Verify: site still serves every path; `pnpm test` and `pnpm build` pass; no references to removed code.

## Session log
- 2026-12-28: Planning conversation. Findings: the "uncommitted work" was one unpushed commit; the live sitemap advertised a non-resolving domain and omitted four live recipes; the Notion refresh behavior is Vercel ISR, not react-notion-x. Decisions: official API, private structured CMS, webhook freshness, Topo Dark design (discovery/decision-log.md has the full sequence).
- 2026-12-28: Steps 1 to 5 built on branch `redesign/v2` (commits `99ba235` through `e4633b5`, listed in steps/). The owner then asked to review before any commit; from this point nothing is committed without review.
- 2026-12-28: Adopted basic-sdlc in place of lite-sdd; added `nextjs` and `notion` packs and the `sdlc-discovery` skill to basic-sdlc; wrote this plan from the conversation as a retrospective (documents are marked "pending review", not approved).
- 2026-12-30: Steps 14 to 17 built and the redesign went live on `tannerjuby.me` (PR #3, `832df8a`): webhook and manual refresh routes, parity script, redirects and database-built sitemap and metadata, legacy renderer removed. Production webhook verified. Step 15 was split in three (15, 16, 17); the clean-up is now step 18.
- Deviation: 15 steps is more than a story (3 to 8). Planned as one because there is no epic planner yet.


Approved: 2026-12-29
Amended 2026-12-30 at the developer's request: step 15 was split in three (15 re-sync, 16 legacy features, 17 cutover); step 17 carries the production webhook and secrets work, which was only in `discovery/caching-and-delivery.md`.
