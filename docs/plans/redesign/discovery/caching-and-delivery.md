# Discovery: Caching and content delivery
Date: 2026-12-28      Status: active

## Question
How do edits in Notion reach visitors quickly without calling Notion on every visit, and what CI/CD does content need?

## Evidence
- Today: `revalidate = 10` on both page routes (ISR). After 10 s a visit gets the stale copy and triggers a rebuild; the next visit is fresh. That explains why "force refresh works". The page list is cached 60 s, so a new page can take about a minute. The only workflow runs checks; nothing deploys content.
- Next.js 16.3.4 docs read from `node_modules/next/dist/docs/01-app/`: Cache Components is off, so `unstable_cache` with tags and `revalidate` is the mechanism. `revalidateTag(tag)` with one argument is deprecated; `revalidateTag(tag, 'max')` marks data stale and serves stale once while refreshing; `{ expire: 0 }` makes the next request wait for fresh data.
- Baseline build: 3.7 min compile plus 4.0 min for 69 static pages, about 310 Notion page fetches (the cost of crawling the whole tree).
- Vercel is connected to GitHub (Hobby). Notion Free plan limit of about 3 read requests per second per connection.

## Options considered
- **Keep `revalidate = 10`:** simple, but every page re-hits Notion under traffic and the first visitor after an edit sees stale content.
- **Webhook plus tagged revalidation:** an event invalidates exactly the changed data; pages stay static between events.
- **Full static export:** cheapest, but needs a deploy for every edit.

## Decision
Webhook plus tags. A signed route verifies the Notion webhook and calls `revalidateTag('notion-recipes' | 'notion-portfolio' | 'notion-resume' | 'notion-site', { expire: 0 })` so the next visit is already fresh. A 1 hour `revalidate` is the fallback for every cached read, site settings included (`lib/notion/data.ts`), and a secret-protected manual route covers a missed event.

### Webhook route (step 14)
- `POST /api/revalidate/notion`, `force-dynamic`, `Cache-Control: no-store`. The raw body is read first; the signature (`X-Notion-Signature: sha256=<hex>`, HMAC-SHA256 with the subscription's verification token) is checked with the SDK's `verifyWebhookSignature`.
- Handshake: Notion first sends an unsigned `{ "verification_token": ... }`. The route answers `200` and logs the token only while `NOTION_WEBHOOK_SECRET` is unset, so the owner copies it into Notion once and sets the secret; after that nothing secret is logged. Missing or bad signature is `401`; secret unset is `503` (fail closed).
- Event to tag, by `data.parent.data_source_id` (or the entity id for `data_source.*`): cookbook, ingredients, recipe ingredients → `notion-recipes`; portfolio → `notion-portfolio`; resume entries, skill groups → `notion-resume`; site settings → `notion-site`. Anything else (unknown parent, `page.moved`, a delete with no data source) → `notion`. Each unique tag is expired once per request with `{ expire: 0 }`.
- `POST /api/revalidate` is the manual route: `Authorization: Bearer <REVALIDATE_SECRET>` (compared by hashing both sides, then `timingSafeEqual`), optional `?tag=recipes|portfolio|resume|site`, default everything. Never a secret in the query string. CI runs `pnpm test` and `pnpm build` on pull requests. Content never triggers a deploy.

## Consequences
- Notion is read only when a cache is empty, a tag is revalidated, or the fallback elapses.
- Webhooks reach deployed URLs only; local development uses the cache or the manual route.
- Notion batches rapid edits into one event after a short delay; expect seconds to a minute. The route must dedupe bursts.
- Cache tag names are part of the contract: `notion` (all), `notion-recipes` (recipes, ingredients, lines), `notion-portfolio`, `notion-resume`, `notion-site`.

## Open questions
- Free-plan webhook delivery: **verified 2026-12-30** on the `redesign/v2` preview. A new published recipe row appeared in the cookbook in about a minute with no redeploy. The manual route and the 1 hour fallback remain the safety net for a missed event.
- Notion signs the subscription handshake with the verification token itself, so the route accepts a signed or unsigned handshake while `NOTION_WEBHOOK_SECRET` is unset (found when the first real handshake returned 503).
- A subscription's URL cannot be changed after verification; use the stable branch alias on previews, and add a second subscription for `tannerjuby.me` at cutover (step 15).
- How to serve Notion-hosted images without keeping signed URLs (tentatively: through `next/image`, refreshed with the cache that holds them).
- A page that was fetched more than an hour before a visit may carry an expired image URL; the image pipeline must tolerate it.

## Links
- design.md decision 3; spec R5, R6; step 14; `lib/notion/data.ts`; pack `nextjs` (choose-revalidation-on-purpose), pack `notion` (read-at-revalidation-not-per-visit).
