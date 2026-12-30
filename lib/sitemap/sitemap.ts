import { feedSite } from '../feed/feed.ts'
import { getProjectPath, getRecipePath } from '../notion/slug.ts'
import type { PortfolioItem, Recipe } from '../notion/types.ts'

export type SitemapEntry = {
  url: string
  // ISO 8601, from the row's `lastEditedTime`
  lastmod?: string
}

const staticPaths = ['/', '/cookbook', '/portfolio', '/resume', '/subscribe']

// The pages that exist: the static ones, then every row that has a slug (a row
// without one has no page). Same canonical host as the feed.
export function buildSitemapEntries(
  recipes: Recipe[],
  projects: PortfolioItem[]
): SitemapEntry[] {
  const row = (
    path: string,
    { lastEditedTime }: { lastEditedTime: string }
  ) => ({
    url: `${feedSite}${path}`,
    lastmod: lastEditedTime
  })

  return [
    ...staticPaths.map((path) => ({ url: `${feedSite}${path}` })),
    ...recipes
      .filter((recipe) => recipe.slug)
      .map((recipe) => row(getRecipePath(recipe.slug), recipe)),
    ...projects
      .filter((project) => project.slug)
      .map((project) => row(getProjectPath(project.slug), project))
  ]
}

const entities = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;'
} as const

const escapeXml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => entities[char as keyof typeof entities])

export function buildSitemapXml(entries: SitemapEntry[]): string {
  const urls = entries
    .map(
      ({ url, lastmod }) =>
        `<url><loc>${escapeXml(url)}</loc>${
          lastmod ? `<lastmod>${escapeXml(lastmod)}</lastmod>` : ''
        }</url>`
    )
    .join('\n  ')

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  ${urls}
</urlset>
`
}
