# Step 8: Block renderer and image pipeline
Requirements: R5, R14      Mechanical: no
Status: ✅ done   (always the same mark as this step in master-plan.md)

## What changes
Goal: page bodies render from Notion blocks with our own renderer, and no signed Notion URL ever sits in cached HTML. This also fixes step 7's known issue (images breaking when a cached page outlives its signed URLs). Legacy pages and components stay untouched.

**Facts (checked 2026-12-29 through the API, Notion-Version 2026-12-01):** the 59 bodies (46 recipes, 12 portfolio items, Site Settings) hold only: heading_1 (7), heading_2 (142), heading_3 (40), heading_4 (2), paragraph (136), bulleted_list_item (255), numbered_list_item (351, 23 with nested children), image (16), file (4), bookmark (4), column_list (1) with 2 columns. No toggleable headings. Rich text uses bold, italic, code and url links only. All 20 image and file blocks are Notion-hosted signed URLs; `blocks.retrieve` returns a fresh one (1 request, observed about 1 hour of life).

1. **Block data** (`lib/notion/blocks.ts`, `node:test`): `fetchPageBody(client, pageId)` reads children recursively with pagination; `mapBlocks` turns the raw blocks into a small typed tree: rich text as runs (text, bold, italic, code, strikethrough, underline, href), consecutive list items grouped into one bulleted or numbered list with nested items, `columns` with their width ratio, image/file/bookmark with caption, divider, and `{ type: 'unsupported', original }` for anything else. Cached getters in `data.ts` per kind (`getRecipeBody`, `getPortfolioBody`), tagged like their parents, 1 hour fallback.
2. **Renderer** (`components/modules/blocks/BlockRenderer/` plus small folders where a block needs one): server components built from Mantine (`Title`, `Text`, `List`, `Anchor`, `Image`, `Divider`, `SimpleGrid`/`Grid`, `Card`). Heading_1..4 render as Title levels 2..5 (the page's own title is the h1). Bookmarks render as a link card with host and caption (no preview fetch). External links get `rel="noopener noreferrer"`. Images through Mantine `Image` with `next/image`, caption in a `figure`. Unsupported blocks render nothing and are logged with their type (shown safely, never raw).
3. **Stable image route (R5, R14).** Images and files are addressed by a stable path, never a signed URL:
   - `lib/notion/media.ts`: `mediaPath(blockId)` returns `/media/block/<id>/<sig>`, where `sig` is an HMAC of the id keyed from the server-only `NOTION_TOKEN` (no new secret); `verifyMedia(id, sig)` uses a constant-time compare.
   - `app/media/block/[id]/[sig]/route.ts`: verifies the signature first (bad signature, 404, no Notion call); retrieves the block (1 request); only `image` and `file` blocks are served (anything else, 404); responds 307 to the fresh signed URL with a short `Cache-Control` so no CDN keeps a redirect to an expired URL.
   - Site Settings: the home page passes `/media/site/avatar` and `/media/site/hero/<n>`; `app/media/site/...` re-reads the one Site Settings row (only the `Avatar` and `Hero Images` properties) for a fresh URL and redirects the same way; `<n>` must be an integer in range, else 404.
   - `next/image` optimizes the stable path, so the optimizer cache is keyed by a stable source and no cached page holds a signature. Home page images move to this path (step 7's images).
   - **Reads per image:** one Notion request happens only when an image is not in the optimizer cache (first view per size after a deploy or cache expiry), never per page view. This is the one deliberate narrowing of R5's "no request on a page view"; it is within the free limits (about 20 body images plus 4 site images).
4. **Cleanup.** After checking that the optimizer follows the redirect without a `remotePatterns` entry, remove the `prod-files-secure.s3.us-west-2.amazonaws.com` pattern step 7 added; update `AGENTS.md` map.
5. **Throwaway check page** `app/(site)/body-check/page.tsx` (`noindex`, `notFound()` in production): renders all 58 recipe and portfolio bodies in a list so each can be checked in a browser. Deleted in step 9.
6. **Tests (written first).** `node:test` (new files added to `test:unit`): `mapBlocks` on real-shaped fixtures (list grouping, nesting, columns, rich text runs, unsupported); `media` sign/verify (tamper, wrong id, truncated signature fail); the media route handler with a fake Notion client (valid signature gives 307 to the fresh URL; bad signature gives 404 with zero Notion calls; a paragraph block id gives 404). Vitest: `BlockRenderer` renders every type in use and asserts visible text, heading levels, list nesting, link attributes, image alt and caption, column layout; an unsupported block renders nothing and logs.

Not in this step: portfolio and recipe routes that mount the renderer (steps 9, 12), cook mode, Vercel Blob or any image copying, webhooks (13), removing legacy code (14).

## Policies that apply
- core: tests-in-the-step, no-secret-leakage
- karpathy: goal-driven-execution, simplicity-first, surgical-changes, think-before-coding
- ponytail: minimum-code, reuse-ladder, root-cause-fixes
- tdd: tests-first, meaningful-assertions
- react: follow-existing-patterns, typed-and-complete-ui
- security: validate-at-boundaries
- nextjs: choose-revalidation-on-purpose, read-installed-docs-first, server-client-boundaries, internal-links, secrets-stay-on-the-server
- notion: official-api-pinned-version, public-content-privacy, read-at-revalidation-not-per-visit, read-only-site-token, schema-tolerant-reads
- mantine: mantine-first, style-props-then-scss-modules, atomic-component-folders

## Verification
- `pnpm test` → typecheck, lint, format, `node:test` and Vitest all pass, including the new suites.
- Stop `pnpm dev`, then `pnpm build` → passes; page count not lower than step 7's 69.
- `curl` a `/media/block/<id>/<sig>` path from the body-check page → 307 to a signed URL that returns 200 as an image; a tampered signature → 404.
- `/`, and a rendered body page, contain no `X-Amz-` in their HTML (so no cached page can hold an expired URL); `/_next/image?url=/media/...` returns 200 `image/*`.
- Body-check page shows all 58 bodies with no "unsupported" log lines.
- Rule check: no raw `div`/`span`/`a`/`img` or `style=` in new components without a comment; every component folder has its `.test.tsx`; no token in logs, responses or the repo.
- Legacy check: `/cookbook`, `/portfolio`, `/resume` still load unchanged.

## Functional checks (for the developer to try by hand)
1. Open `/body-check`, scroll the recipes → steps, ingredients notes and headings read correctly; no stray raw text, no console errors.
2. Find a recipe with an image and the project with the column layout → images show with captions; columns sit side by side on desktop and stack on a phone.
3. Open `/` and the body-check page after leaving the dev server idle for an hour (or restart it) → all images still load, no expired-link errors.
4. Click a bookmark card and a rich-text link → opens the right site in a new tab.
5. View page source of `/` → no `amazonaws.com` link anywhere.
6. Toggle dark/light → body text, links and captions stay readable.

Approved: 2026-12-29

## Implementation log
- Not mine (changed before the step): none (tree clean on `redesign/v2`, `main` 0 ahead).
- Verify results:
- Review findings and rounds:
- Disputes:
- Changes requested by the developer:
- Implementation (agent): tests written first and seen failing (module missing) for `lib/notion/blocks.test.ts`, `media.test.ts`, `media-response.test.ts`, the `fetchSiteImages` case in `queries.test.ts`, and the four `components/modules/blocks/*` suites; then implemented to green.
- Deviation 1 (important): the media routes answer 200 with the image bytes, not 307. Checked live: Next's image optimizer reads a local path internally and does not follow redirects (`/_next/image?url=/media/...` returned 400 "internal response is invalid" with a 307 route). Serving the bytes keeps the stable path and no signed URL in HTML; the optimizer caches per size. Route sends `Cache-Control: public, max-age=300`, `nosniff`, a sandbox CSP, `attachment` for non-images; https sources only.
- Deviation 2: the S3 `remotePattern` is removed (verified: `/_next/image` returns 200 for the avatar, hero and a body image without it).
- Deviation 3: `unsupported` blocks keep only `blockType`, not `original` (so content can never be logged). Links and bookmarks with schemes other than http, https, mailto, tel lose the link (bookmark becomes unsupported).
- Deviation 4: with no signed URL in the page, home `revalidate` is 3600 (was 1800) and `getSiteSettings` revalidates hourly.
- Mantine in server components: dot parts (`List.Item`, `Grid.Col`) are undefined there, so `ListItem` and `GridCol` are imported by name; `NextImage` cannot be passed as `component` from a server component, so `ImageBlock` uses `NextImage` plus a small SCSS module.
- The dev server's Turbopack cache was corrupted when the config changed; I deleted `.next/dev/cache/turbopack` (dev cache only) and restarted `pnpm dev` on :3000.
- Review round 1 (agent): fixes 1 to 3 made, finding 4 disputed.
  - Finding 1 (route tests): `app/media/media-routes.test.ts` (Vitest, `app/**/*.test.ts` added to the include, `server-only` aliased to `test-utils/server-only.ts`) calls the real `GET` of both route files, faking only the Notion client (`getClient`) and `fetch`. Covers bad signature (404, zero Notion calls, zero fetches), valid signature (200, bytes, Content-Type, Cache-Control, nosniff, one retrieve), a paragraph block id (404), a rejected fetch (bare 502, no URL), site avatar and hero index, and out-of-range, non-integer, negative, leading-zero, exponent and traversal indices (404, no Notion request when malformed). These pass on first run, because the routes already behaved this way; a mutation check (signature verify forced to true) made the bad-signature test fail, then the file was restored.
  - Finding 2 (fetch bounds): `lib/notion/media-response.ts` allows only `prod-files-secure.s3.us-west-2.amazonaws.com` over https with no credentials (the only host seen on all 20 live image and file blocks; the SDK types and discovery notes name no other, so none was added; one line to add if Notion moves files), uses `redirect: 'manual'` (a redirect is a 502), `AbortSignal.timeout` (10 s), a 20 MB cap (Content-Length check, plus a counting TransformStream that errors the stream when exceeded), and serves inline only jpeg, png, gif, webp, avif (everything else, SVG included, is `application/octet-stream` with `attachment`). Tests first: 7 of 11 failed before the change (host, redirect, streamed cap, timeout, content types, headers). Consequence: an external-URL image block (none exist today) is refused with 404 instead of proxied.
  - Finding 3 (empty containers): `BlockRenderer` renders nothing for an empty list, empty heading, empty column or columns with no content, and no `Stack` when nothing shows. Tests first: 4 failed. The unsupported half is disputed below.
  - Finding 4 disputed below.
- Disputes:
  - Finding 3, unsupported blocks: the approved plan (step 8 item 2) says "unsupported blocks render nothing and are logged with their type". Rendering a visible placeholder would expose editor-only content structure on a public page and contradict the plan. Kept: nothing rendered, type-only `console.warn` (now also for unsupported blocks inside lists and columns, once per render).
  - Finding 4, one Notion request per uncached image: this is the narrowing the developer approved in plan item 3 ("Reads per image"): a request happens only when the optimizer cache is empty for a size, never per page view, about 24 images in total. Nothing cheap and safe is left to add: the route already sends `Cache-Control: public, max-age=300, s-maxage=300`, the optimizer caches the processed result per size, and storing the signed URL or bytes longer, or an in-memory dedupe, was ruled out. Departure recorded here only.
- Review round 2 (agent): red-first evidence for `app/media/media-routes.test.ts`. Each production break was applied alone, only that test file was run, then the file was restored (checksums identical before and after; `pnpm test` green). One real gap found and fixed: the bad-signature test only went red through an incidental `TypeError` (the fake `retrieve` returned nothing), so it now puts a servable image block behind the id. All rows below ran after that fix (1a and 1b re-run).

| Behavior | Mutation (one at a time) | Test that went RED |
| --- | --- | --- |
| Bad signature gives 404 (and zero fetches) | `verifyMedia` always returns true | bad signature: `expected 200 to be 404` |
| Bad signature costs zero Notion calls | `retrieve` called before the signature check | bad signature: `not to be called at all, but actually been called 1 times`; valid signature: retrieve not called once with args |
| Valid gives 200 | status 200 to 201 | valid signature; site avatar and hero |
| Valid serves the bytes | body replaced with `null` | valid signature: bytes not deeply equal |
| Valid sets Content-Type | always `application/octet-stream` | valid signature: `expected 'application/octet-stream' to be 'image/png'` |
| Valid sets Cache-Control | `no-store` | valid signature: `expected 'no-store' to be 'public, max-age=300, s-maxage=300'` |
| Valid sets nosniff | header removed | valid signature: `expected null to be 'nosniff'` |
| Valid makes exactly one `blocks.retrieve` | `retrieve` called twice | valid signature: not called once with arguments |
| Non image/file block gives 404 | missing media returns a fetchable URL | non-image block: `expected 200 to be 404` |
| Rejected fetch gives 502 | catch returns 500 | rejected fetch: `expected 500 to be 502` |
| Rejected fetch body has no URL | catch returns `String(error)` as body | rejected fetch: body `'Error: connect failed for https://pro...'` not `''` |
| Hero index: leading zero rejected | digits regex `/^\d+$/` | index `01`: `expected 200 to be 404` |
| Hero index: non-integer and malformed rejected | no digit check | `abc`, `1.5`, `-1`, `../x`: Notion called 1 time; `01`, `1e0`: 200 |
| Hero index out of range gives 404 | index taken modulo the image count | out-of-range: `expected 200 to be 404` |
| Malformed target costs zero Notion requests | route's `parseSiteTarget` pre-check removed | all six malformed indices and the unknown target: Notion called 1 time |
| Site avatar served | avatar resolves to `heroImages[0]` | avatar and hero: fetched URL list differs |
| Site hero by index | index minus one | avatar and hero: URL list differs; out-of-range: `expected 200 to be 404` |
| Unknown target gives 404 | unknown kind parsed as avatar | unknown target: `expected 200 to be 404` |
- Final verify: `pnpm test` passes (typecheck, lint, format, `node:test` 131 pass, Vitest 20 files / 71 tests). `pnpm build` passes (70/70 pages; `/` has no `X-Amz` or `amazonaws`; `/body-check` builds as a 404). Reviews (GPT-6 Luna): no unresolved findings after round 3; Disputes 3 and 4 accepted.
- Deferred: invalidation on edit (webhook route) is step 13; the hourly fallback applies until then. Not checked: file blocks live, behavior after the one-hour expiry, a full browser pass (mobile, dark mode, columns, console), and the baseline-screenshot comparison of legacy pages.
- Not mine (left unstaged): `docs/plans/redesign/discovery/open-questions.md` (the image-cropping idea, now also a task in Notion).
