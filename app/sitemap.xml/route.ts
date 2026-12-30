import { buildSitemapEntries, buildSitemapXml } from '@/lib/sitemap/sitemap'
import { getPortfolioItems, getRecipes } from '@/lib/notion/data'

// One hour, like the cached Notion reads, so a new row is listed within the
// hour. Must be a literal for Next to read it.
export const revalidate = 3600

const hour = 60 * 60

export async function GET() {
  const [recipes, projects] = await Promise.all([
    getRecipes(),
    getPortfolioItems()
  ])

  return new Response(buildSitemapXml(buildSitemapEntries(recipes, projects)), {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': `public, max-age=${hour}, s-maxage=${hour}, stale-while-revalidate=${hour}`
    }
  })
}
