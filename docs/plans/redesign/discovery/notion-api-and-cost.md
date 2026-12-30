# Discovery: Notion API, access and cost
Date: 2026-12-28      Status: active

## Question
How should the site read Notion, what does the official API require, and what will it cost on a Free workspace and Vercel Hobby?

## Evidence
- The old site used `notion-client` and `react-notion-x`, Notion's private web API: no token, but no way to query a database with filters or search. That is why the cookbook had only saved tabs.
- Notion's changelog (read 2026-12-28): the latest API version is `2026-12-01`; the JS SDK `@notionhq/client` v5.35.2 defaults to `2025-09-03`, so the version must be passed explicitly. Since `2026-12-01`, queries return only each page's title unless `filter_properties` is given. Data source queries support typed filters and sorts; a Views API exposes saved views; `page.created` webhooks arrive within seconds; the Notion MCP connector is separate from the site's token.
- Pricing and limits (request-limits and workspace-block-limits pages): no per-request charge found. Non-Business plans: 180 requests per minute per connection and about 3 per second for data source queries; the SDK retries on 429. The Free-plan block cap (5,000 blocks for new single-member workspaces after 2026-11-23, 1,000 with two or more members, none for older single-member ones) applies to writes by internal connections, not to personal access tokens, and not to reads. The site only reads.
- Token types (connections-and-tokens overview): a personal access token (PAT) uses the owner's access, needs no sharing, and cannot subscribe to webhooks. An internal connection has its own access, only to pages shared with it, and can subscribe to webhooks. In the Developer portal these are now called "connections" (tabs: Workers, Developer connections, Personal access tokens, MCP tokens).
- Verified live: the "tannerjuby.me website" connection authenticates as a bot, with API `2026-12-01`, and sees nothing until pages are shared.

## Options considered
- **Hybrid:** official API for databases, keep react-notion-x for page bodies. Lowest risk, but keeps the unofficial dependency.
- **Full official API:** own block renderer, no private-API dependency. More work, fully custom design.
- **Stay unofficial:** client-side filtering only. Smallest change, none of the new features, and keeps the dependency.

## Decision
The owner chose hybrid but asked to design it so react-notion-x can be retired immediately, which in practice means the full official API with our own renderer (step 7). Use a read-only internal connection for the site, local and production alike; a PAT only for ad-hoc scripts. Keep the PAT out of Vercel.

## Consequences
- A token is needed (`NOTION_TOKEN`), shared with only the Personal Website CMS page tree.
- Webhooks require the connection, not a PAT, and a deployed public URL.
- All writes (migration, CMS edits by the agent) go through the owner's Notion connector, which is a different credential.
- Costs stay at the free tiers as long as Notion is read at revalidation time (see caching-and-delivery.md).

## Open questions
- Confirm webhooks are available on the Free plan when the subscription is created.
- Notion workspace plan and member count were taken from the owner ("Free, guests only"); the block cap is irrelevant for reads.

## Links
- design.md decisions 1 and 2; spec R5; `lib/notion/client.ts`; `.env.example`; pack `notion` (read-only-site-token, official-api-pinned-version).
