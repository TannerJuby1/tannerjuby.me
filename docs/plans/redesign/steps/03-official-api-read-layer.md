# Step 3: Official-API read layer
Requirements: R3, R4, R5      Mechanical: no
Status: ✅ done   (always the same mark as this step in master-plan.md)

Retrospective record.

## What changes
- `lib/notion/`: `client.ts` (pins 2026-12-01), `queries.ts` (schema-aware `filter_properties`, SDK pagination, unpublished dropped, newest first), `properties.ts` (mappers), `slug.ts`, `types.ts`, `data.ts` (server-only `unstable_cache` with tags).
- `site.config.ts` and `lib/config.ts` carry data source ids; `tsconfig.json` allows `.ts` imports so Node's test runner can load the modules.

## Policies that apply
notion (official-api-pinned-version, schema-tolerant-reads, read-at-revalidation-not-per-visit, stable-urls), nextjs (secrets-stay-on-the-server), tdd.

## Verification
- `pnpm test:unit` → slug parity test: the 58 database titles equal the live slug set exactly; mapper and query tests against API-shaped fixtures (only the API is faked).
- Live read through the site's code with the connection token → counts and slugs as expected.

## Functional checks (for the developer to try by hand)
1. Create `.env.local` with `NOTION_TOKEN` → the audit scripts list recipes with slugs.

Approved: retrospective

## Implementation log
- Commit: `06b473b` (later extended in step 5).
- Finding: `revalidateTag` in this Next version needs a second argument; `'max'` serves stale once, `{ expire: 0 }` blocks for fresh (feeds step 12).
- Finding: the SDK helper `collectAllDataSourceRows` handles pagination; a hand-rolled lookup capped at 100 rows caused a partial link run during migration (see discovery/migration-playbook.md).
