# Internal navigation

Adapted from `rules/templates/react/internal-links.mdc` in the shared AI library. Applies to links, route transitions, and Notion page URL changes.

## Routing contract

- The application uses the Next.js App Router in `app/`.
- Use `Link` from `next/link` for ordinary app-owned links. Consult the installed Next.js docs before changing framework navigation APIs.
- For imperative client navigation, use the App Router API from `next/navigation` when a link cannot express the interaction.
- `components/NotionPage.tsx` supplies `nextLink: Link` to `react-notion-x`.
- Within Notion-rendered navigation, follow `components/NotionPageHeader.tsx`: use `components.PageLink` and `mapPageUrl` from `useNotionContext()` for Notion page IDs.

## Required behavior

- Map Notion page IDs through `lib/map-page-url.ts`; do not construct slug or UUID paths independently in UI components.
- Preserve root-page mapping to `/`, configured ID inclusion, canonical slugs, and query parameters such as `lite`.
- Keep canonical absolute URLs aligned with `getCanonicalPageUrl` and the existing metadata flow; do not substitute a development URL into metadata.
- Distinguish Notion `pageId` entries from explicit `url` entries in navigation configuration.
- Use normal browser link behavior for external URLs, downloads, `mailto:`, `tel:`, and intentional full-page navigation. Preserve appropriate `rel` attributes for external links opening a new tab.
- Preserve keyboard activation, modifier-click, focus behavior, and native link semantics. Avoid nested anchors or clickable wrappers that replace a link.
- Do not use `window.location` or `window.open` for routine internal transitions.

## Verification

For affected navigation, check the home link, a non-root Notion page, custom navigation, and any relevant query parameters. Verify the resulting destination and rendered content, not just the presence of an `href`. Check external/download behavior when touched. Account for configured development/production URL differences when testing mapping changes.
