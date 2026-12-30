# Discovery: How the content was migrated, and what went wrong
Date: 2026-12-28      Status: active

## Question
How do we copy and restructure live Notion content safely when the site's own connection cannot write?

## Evidence
- The site connection is read-only by design. Writes went through the owner's Notion connector (MCP tools), usable only inside the agent's Code Mode runtime.
- Code Mode can call `fetch` to a local server, so data could be passed between local Node scripts and the Notion writer.
- The connector's rows query returns at most 100 rows per call in practice; the SDK helper paginates correctly.
- A Notion tool guard blocked a `replace_content` that would have deleted four child pages and a database.
- The first run of the catalog linker found only 100 of 226 entries; the second used the official API for lookups.
- Notion's search index lagged a few seconds after creating databases. Moving a database kept its data source id.
- The repo lives under a synced `~/Documents` folder: rapid delete-then-write cycles produced `name 2.ext` conflict copies (images, renders); fixed by rendering to a temp directory and copying once.

## Options considered
- **One script doing everything:** impossible, because reads of the old pages and writes need different tools.
- **Reader, transformer, writer split:** a Code Mode reader saves raw pages to a local server; a typed, tested repo script builds a plan; a Code Mode writer applies it and is safe to re-run.

## Decision
Reader / transformer / writer, with the parsing in the repo (`scripts/content-migration/`, typed and tested) and thin generic readers and writers in Code Mode. Idempotency by `Legacy ID` (and `Legacy key` for the catalog): a writer skips anything that exists. After each write, audit through the site's own read path (official API, connection token): counts, relations, duplicate keys, slugs against the live URL set, and run the real data through the display code (all lines at all four scale factors). Pilot three recipes (simple, grouped with alternatives, photos plus HTML lists) before the other 43.

## Consequences
- Re-running is safe but the writer is create-only: edits made to old pages after 2026-12-28 are not picked up. Line keys also drifted after rows were removed (bouillon, yeast), so a re-sync must delete and recreate lines per recipe instead of matching by key.
- Photos and PDFs referenced in recipe bodies copied across with the pages (16 images, 4 PDFs).
- Pitfalls to avoid next time: wrap an interpolated regex alternation in a group; paginate with the SDK; scripted edits to files the formatter has already reflowed silently miss, so check the diff; never blanket-replace a page body that has children.

## Open questions
- Re-sync check run 2026-12-30 (step 15): `page_last_edited_at` of all 58 old pages (46 recipes, 12 projects; every row has a `Legacy ID`) compared with the date the new rows were created (2026-12-28 23:25Z to 23:27Z). The newest old-page edit was Mashed Cauliflower on 2026-12-26; none were edited after the migration, so nothing was re-synced. Re-run this check just before cutover (step 17): the old pages stay editable until the owner retires them. Resume entries and Site Settings were not part of this check.

## Links
- steps/04; `scripts/content-migration/*`; pack `notion` (migrate-content-expand-then-contract, schema-tolerant-reads).
