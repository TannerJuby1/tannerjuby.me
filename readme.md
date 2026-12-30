# tannerjuby.me

A personal site: a portfolio, a cookbook and a resume. Live at [tannerjuby.me](https://tannerjuby.me).

Notion is the CMS. Each section of the site is a database in a private Notion page, and the site reads it through the official Notion API. Editing a row in Notion updates the site without a deploy.

## Stack

- Next.js 16 (App Router), React 19, TypeScript (ESM), pnpm
- Mantine for the UI, with SCSS modules and a Topo Dark theme
- Notion as the CMS, read with `@notionhq/client` and a read-only connection
- Deployed on Vercel

## Content

The "Personal Website CMS" page in Notion has these databases:

- **Recipes** (with Ingredients and Recipe Ingredients): one row is one cookbook page at `/cookbook/<slug>`.
- **Portfolio Items**: one row is one project page at `/portfolio/<slug>`.
- **Resume Entries** and **Skill Groups**: the resume at `/resume`.
- **Site Settings**: site-wide fields, such as the avatar and the hero images.

Two checkboxes control what shows:

- `Published` hides a row from the site when unchecked: its page is not shown, and it leaves the sitemap and the feed.
- `Featured` puts a row on the home page.

## Freshness

Notion is read at build and revalidation time, not on every visit. Each read is cached with tags per database and refreshed in one of three ways:

- **Webhook:** Notion posts to `/api/revalidate/notion`, which checks the signature and refreshes the matching tags.
- **Fallback:** cached reads expire after 1 hour.
- **Manual:** `POST /api/revalidate` with `Authorization: Bearer $REVALIDATE_SECRET`. Add `?tag=recipes|portfolio|resume|site` to refresh one area; without it, everything is refreshed.

## Setup

```sh
pnpm install
cp .env.example .env.local   # then fill in the values
pnpm dev
```

Environment variables (see `.env.example`):

- `NOTION_TOKEN`: the read-only Notion connection. Server-only.
- `NOTION_WEBHOOK_SECRET`: the webhook verification token from Notion. Server-only.
- `REVALIDATE_SECRET`: the bearer secret for the manual route. Server-only.
- `NEXT_PUBLIC_FATHOM_ID` and `NEXT_PUBLIC_POSTHOG_ID`: optional analytics IDs.

Never commit `.env.local`.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the dev server |
| `pnpm build` | Production build |
| `pnpm test` | Typecheck, lint, format check, unit and component tests |
| `pnpm parity <base-url>` | Check the public paths and the legacy redirects on a deployment (`https://` or `http://localhost`) |
| `pnpm fix` | Format and lint fixes |

## Project plan

The redesign plan (intent, design, spec, steps, and the reasoning behind each decision) is in [`docs/plans/redesign/`](docs/plans/redesign/).

## Credits

This started as a fork of [nextjs-notion-starter-kit](https://github.com/transitive-bullshit/nextjs-notion-starter-kit) by Travis Fischer, released under the MIT License. See [LICENSE](LICENSE).
