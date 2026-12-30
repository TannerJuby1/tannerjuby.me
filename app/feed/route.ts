import { buildFeedItems, buildFeedXml } from '@/lib/feed/feed'
import { getPortfolioItems, getRecipes } from '@/lib/notion/data'

// The one legacy file step 13 replaces: same address, new content. It lists
// recipes and projects from the cached Notion reads, so a new row shows up
// within the hour. Must be a literal for Next to read it.
export const revalidate = 3600

const hour = 60 * 60

export async function GET() {
  const [recipes, projects] = await Promise.all([
    getRecipes(),
    getPortfolioItems()
  ])

  return new Response(buildFeedXml(buildFeedItems(recipes, projects)), {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': `public, max-age=${hour}, s-maxage=${hour}, stale-while-revalidate=${hour}`
    }
  })
}
