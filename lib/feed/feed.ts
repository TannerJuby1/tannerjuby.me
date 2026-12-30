import RSS from 'rss'

import { getProjectPath, getRecipePath } from '../notion/slug.ts'
import type { PortfolioItem, Recipe } from '../notion/types.ts'

// The canonical address. Feed readers store absolute links, so this does not
// follow the host the page was served from.
export const feedSite = 'https://tannerjuby.me'
export const feedPath = '/feed'

export type FeedItem = {
  title: string
  description: string
  url: string
  // ISO 8601, from the row's `Date added`
  date: string
}

// Characters XML 1.0 cannot hold at all (they would make the whole feed
// unreadable), whatever someone typed into Notion.
// eslint-disable-next-line no-control-regex
const notXml = /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g

const clean = (value: string) => value.replace(notXml, '')

type Row = {
  title: string
  slug: string
  dateAdded: string
  types?: string[]
  tags: string[]
}

function item(row: Row, text: string, path: string): FeedItem {
  return {
    title: clean(row.title),
    description: clean(text || [...(row.types ?? []), ...row.tags].join(', ')),
    url: `${feedSite}${path}`,
    date: `${row.dateAdded}T00:00:00.000Z`
  }
}

// Recipes and projects, newest first. A row without a slug has no page, so it
// is left out; ties are ordered by title so the feed does not shuffle.
export function buildFeedItems(
  recipes: Recipe[],
  projects: PortfolioItem[]
): FeedItem[] {
  return [
    ...recipes
      .filter((recipe) => recipe.slug)
      .map((recipe) =>
        item(recipe, recipe.overview, getRecipePath(recipe.slug))
      ),
    ...projects
      .filter((project) => project.slug)
      .map((project) =>
        item(project, project.summary, getProjectPath(project.slug))
      )
  ].toSorted(
    (a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title)
  )
}

// The `rss` package escapes every value (CDATA for text, entities for links).
export function buildFeedXml(items: FeedItem[]): string {
  const feed = new RSS({
    title: 'Tanner Juby: recipes and projects',
    description: 'New recipes and projects from tannerjuby.me.',
    site_url: feedSite,
    feed_url: `${feedSite}${feedPath}`,
    language: 'en',
    ttl: 60
  })

  for (const { title, description, url, date } of items) {
    feed.item({ title, description, url, guid: url, date, categories: [] })
  }

  return feed.xml({ indent: true })
}
