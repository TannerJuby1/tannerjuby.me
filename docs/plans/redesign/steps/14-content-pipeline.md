# Step 14: Content pipeline
Requirements: R5, R6      Mechanical: no
Status: ✅ done   (always the same mark as this step in master-plan.md)

## What changes
- `lib/notion/webhook.ts` (pure, `node:test`): `tagsForEvent(payload, dataSources)` maps a Notion event to the cache tags to expire, and `verifySignature(rawBody, header, token)` wraps the SDK's `verifyWebhookSignature` (HMAC-SHA256, `X-Notion-Signature: sha256=<hex>`, raw body).
  - Mapping by `data.parent.data_source_id` (present on page events), using `notionDataSources` in `lib/config.ts`: cookbook, ingredients, recipeIngredients → `notion-recipes`; portfolio → `notion-portfolio`; resumeEntries, skillGroups → `notion-resume`; siteSettings → `notion-site`. `data_source.*` events use the event entity's id the same way. Anything not recognised (unknown parent, `page.moved`, `page.deleted` with no data source) → `notion` (everything). Never an empty result for a signed event.
- `app/api/revalidate/notion/route.ts` (`POST`): reads the raw text first, then:
  - Handshake: a body with `verification_token` and no signature is answered `200`. The token is logged to the Vercel function log **only while `NOTION_WEBHOOK_SECRET` is unset**, so the owner can paste it into Notion once and set it; after that nothing secret is ever logged.
  - Otherwise: missing/invalid signature → `401`; secret unset → `503` (fail closed); valid → `revalidateTag(tag, { expire: 0 })` for each unique tag, `200` with the tag list. Repeated events are idempotent, so dedupe is per request (unique tags), no shared state.
- `app/api/revalidate/route.ts` (`POST`): the manual route. `Authorization: Bearer <REVALIDATE_SECRET>` compared in constant time (hash both, `timingSafeEqual`); optional `?tag=recipes|portfolio|resume|site` (default all). Wrong/missing → `401`; secret unset → `503`. Secrets are never accepted in the query string (URLs get logged).
- `.env.example`: `NOTION_WEBHOOK_SECRET` and `REVALIDATE_SECRET`, server-only, with comments. Both routes set `dynamic = 'force-dynamic'` and `Cache-Control: no-store`.
- `.github/workflows/build.yml`: trigger `pull_request` plus `push` to `main` (instead of every push), add `pnpm build` with `NOTION_TOKEN` from a repository secret. The owner adds the secret; if a build without it fails, that is reported, not hidden.
- `docs/plans/redesign/discovery/caching-and-delivery.md`: fix "30 min for site settings" (the code uses 1 h, `lib/notion/data.ts:92`); record the handshake, the event→tag mapping, and the Free-plan result once checked. `open-questions.md` item "Free-plan webhooks" updated after the preview check.
- Unchanged on purpose: `lib/notion/data.ts` tags and the 1 h fallback already exist.

## Policies that apply
From the curator:
- core: `tests-in-the-step`, `no-secret-leakage`
- karpathy: `goal-driven-execution`, `think-before-coding`, `simplicity-first`, `surgical-changes`
- ponytail: `minimum-code`, `reuse-ladder` (its one-check is superseded by tdd)
- tdd: `tests-first`, `meaningful-assertions`
- security: `validate-at-boundaries`, `authz-checked-server-side`, `careful-dependencies` (only if dependencies change; none planned)
- nextjs: `read-installed-docs-first`, `choose-revalidation-on-purpose`, `secrets-stay-on-the-server`, `server-client-boundaries`
- notion: `read-at-revalidation-not-per-visit`, `read-only-site-token`
- react: `follow-existing-patterns`
- Not applicable: mantine (no UI); the other notion policies.

## Verification
- `pnpm test` → typecheck, lint, format, unit and component suites pass; the new unit suite is listed in `test:unit`.
- `pnpm test:unit` → mapping covers each data source, `data_source.*`, unknown parent → `notion`; signature accepts a body signed with `signWebhookPayload`, rejects a changed body, wrong token, missing and malformed header.
- `pnpm test:components` (Vitest, mocks only `next/cache` and the secret env) → webhook route: handshake 200, no signature 401, bad signature 401, secret unset 503, valid event calls `revalidateTag` once per unique tag with `{ expire: 0 }`; manual route: no/wrong bearer 401, unset 503, right bearer revalidates (all, and one named tag), unknown `?tag` 400.
- `pnpm build` → passes with `NOTION_TOKEN` set.
- Preview deployment (owner): add a test recipe row in Notion → it appears within about a minute with no redeploy; confirm the Free plan delivers the webhook.

## Functional checks (for the developer to try by hand)
1. `curl -i -X POST <preview>/api/revalidate` with no header → `401`; with `Authorization: Bearer <wrong>` → `401`.
2. Same with the right secret → `200` and the tag list; reload a recipe page after editing it in Notion → the edit shows.
3. In Notion, create the webhook subscription pointing at `<preview>/api/revalidate/notion`; open the function log, copy the verification token, paste it into Notion, set `NOTION_WEBHOOK_SECRET`, redeploy → verification passes and the log no longer shows the token. Rotating later means re-creating the subscription and repeating this check (the new token is logged once, because the secret has to be unset for that handshake); the old one is retired.
4. Add a new published recipe in Notion → within about a minute it is in the cookbook and has its own page, no deploy.
5. Change a Site Settings headline → the home page updates; unpublish a project → it disappears from the index.
6. Open a pull request → the CI workflow runs `pnpm test` and `pnpm build` once (not twice).

Approved: 2026-12-30

## Implementation log
- Not mine (changed before the step): `docs/plans/redesign/discovery/open-questions.md` (renumbers "step 13" to "step 14", adds an image-cropping idea). This step will edit the Free-plan webhook line of that file after the preview check; I will ask before touching it.
- Branch `redesign/v2`, `main` is 0 commits ahead, 27 commits ahead of `main`.
- Recon facts: `revalidateTag(tag, { expire: 0 })` is the documented webhook form in this Next (16.3.4); the SDK (`@notionhq/client` 5.35.2) exports `verifyWebhookSignature` and `signWebhookPayload`; page events carry `data.parent.data_source_id`; the existing HMAC pattern is in `lib/notion/media.ts`.
- Verify results: `pnpm test` exit 0 (typecheck, lint, format, 316 unit, 291 component tests) after round 2. `pnpm build` NOT verified: Notion returned 429 (retry-after 59) while prerendering `/cookbook/[slug]`, after a corrupt Turbopack cache had to be moved aside; rerun after the limit clears. Free-plan webhook delivery and the repository `NOTION_TOKEN` secret are the owner's to check.
- Review findings and rounds: round 1: step review none; security blocking (unbounded body) fixed with a 64 KiB cap and 413; blocking (log verification token) disputed, ruled by the developer (see Disputes); non-blocking: CI no longer runs on branch pushes without a PR (as planned). Round 2: body cap resolved. Reviewers: GPT-6 Luna.
- Disputes (finding, both sides, your ruling and date): Logging the handshake token (no-secret-leakage, secrets-stay-on-the-server; two reviewers, blocking) vs the approved plan (log only while the secret is unset). Developer ruled 2026-12-30: keep, and rotate after setup (re-create the subscription so the logged token is retired). A documented departure from `no-secret-leakage`.
- Changes requested by the developer:
