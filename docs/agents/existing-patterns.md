# Follow existing implementation patterns

Adapted from `rules/templates/react/follow-existing-patterns.mdc` in the shared AI library. Applies when adding or substantially changing application code.

## Project map

| Area | Existing implementation |
| --- | --- |
| Routes and layouts | Next.js App Router in `app/`; `app/page.tsx`, `app/[pageId]/`, and `app/layout.tsx` |
| Notion rendering | `components/NotionPage.tsx` configures `react-notion-x` components and URL mapping |
| Navigation | `components/NotionPageHeader.tsx`, `lib/map-page-url.ts`, and `lib/get-canonical-page-id.ts` |
| Server page data | `lib/get-page-data.ts` and `lib/resolve-notion-page.ts` |
| Notion client and enrichment | `lib/notion-api.ts`, `lib/notion.ts`, and `lib/merge-navigation-record-maps.ts` |
| Site configuration | `site.config.ts`, `lib/site-config.ts`, and `lib/config.ts` |
| Theme and client providers | `app/providers.tsx` and `lib/use-dark-mode.ts` |
| Styles | `components/styles.module.css`, `styles/global.css`, `styles/notion.css`, and `styles/prism-theme.css` |
| Behavior tests | `lib/merge-navigation-record-maps.test.ts` using `node:test` and `node:assert/strict` |

## Required behavior

- Read the nearest analogous implementation and its callers before editing.
- Consult the installed Next.js docs as directed by `AGENTS.md`; preserve App Router server/client boundaries and `server-only` modules.
- Keep Notion fetching, record-map enrichment, and page resolution in their existing server-side owners. Preserve cache lifetimes and the precedence of fresh page data over partial navigation data.
- Reuse the renderer's component overrides and Notion context instead of creating a parallel rendering or navigation layer.
- Keep site-wide choices in the existing configuration flow and theme behavior in the existing provider/hook.
- Preserve stylesheet ownership and import order: library styles are imported before project overrides in `app/layout.tsx`.
- Match local import, export, naming, and component patterns. Use modern TypeScript ESM, pnpm, oxfmt, and oxlint.
- Use existing React state and providers where appropriate. Introduce a new state, form, UI, or data-fetching library only for a demonstrated requirement.
- Explain architectural departures. Following a pattern is not a reason to reproduce a known bug.
