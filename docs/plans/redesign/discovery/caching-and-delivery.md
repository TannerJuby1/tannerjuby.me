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
Webhook plus tags. A signed route verifies the Notion webhook and calls `revalidateTag('notion-recipes' | 'notion-portfolio' | 'notion-resume' | 'notion-site', { expire: 0 })` so the next visit is already fresh. A 1 hour `revalidate` is the fallback (30 min for site settings, whose image URLs expire sooner), and a secret-protected manual route covers a missed event. CI runs `pnpm test` and `pnpm build` on pull requests. Content never triggers a deploy.

## Consequences
- Notion is read only when a cache is empty, a tag is revalidated, or the fallback elapses.
- Webhooks reach deployed URLs only; local development uses the cache or the manual route.
- Notion batches rapid edits into one event after a short delay; expect seconds to a minute. The route must dedupe bursts.
- Cache tag names are part of the contract: `notion` (all), `notion-recipes` (recipes, ingredients, lines), `notion-portfolio`, `notion-resume`, `notion-site`.

## Open questions
- Free-plan webhook delivery is unverified.
- How to serve Notion-hosted images without keeping signed URLs (tentatively: through `next/image`, refreshed with the cache that holds them).
- A page that was fetched more than an hour before a visit may carry an expired image URL; the image pipeline must tolerate it.

## Links
- design.md decision 3; spec R5, R6; step 13; `lib/notion/data.ts`; pack `nextjs` (choose-revalidation-on-purpose), pack `notion` (read-at-revalidation-not-per-visit).
