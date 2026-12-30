import { describe, expect, it, vi } from 'vitest'

// The only mock is the Notion-backed reads. The route, the feed builder and the
// XML library are the real ones, and the output is parsed back as XML.
const rows = vi.hoisted(() => {
  const base = {
    tags: [] as string[],
    hasCover: false,
    featured: false,
    lastEditedTime: '2026-01-01T00:00:00.000Z'
  }

  return {
    recipes: [
      {
        ...base,
        id: 'r1',
        title: 'Mac & <b>Cheese</b>',
        slug: 'mac-and-cheese',
        overview: 'Cheesy ]]> and "creamy".',
        yield: '',
        dateAdded: '2026-03-01'
      },
      {
        ...base,
        id: 'r2',
        title: 'Plain Toast',
        slug: 'plain-toast',
        overview: '',
        tags: ['Breakfast'],
        yield: '',
        dateAdded: '2025-11-20'
      }
    ],
    projects: [
      {
        ...base,
        id: 'p1',
        title: 'Atomic Components',
        slug: 'atomic-components',
        types: [],
        timeline: '',
        project: '',
        summary: 'A library.',
        dateAdded: '2026-02-10'
      }
    ]
  }
})

vi.mock('../../lib/notion/data', () => ({
  getRecipes: vi.fn<() => Promise<typeof rows.recipes>>(
    async () => rows.recipes
  ),
  getPortfolioItems: vi.fn<() => Promise<typeof rows.projects>>(
    async () => rows.projects
  )
}))

import { getPortfolioItems, getRecipes } from '../../lib/notion/data'
import { GET } from './route'

const parse = (xml: string) => new DOMParser().parseFromString(xml, 'text/xml')

describe('GET /feed', () => {
  it('is RSS with the right content type, cached for an hour', async () => {
    const response = await GET()

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toMatch(
      /^application\/rss\+xml/
    )
    expect(response.headers.get('Cache-Control')).toContain('max-age=3600')
  })

  it('lists every recipe and project, newest first, with absolute site links', async () => {
    const document = parse(await (await GET()).text())

    expect(document.querySelector('parsererror')).toBeNull()
    expect(document.documentElement.tagName).toBe('rss')

    const items = [...document.querySelectorAll('item')]

    expect(
      items.map((item) => item.querySelector('title')!.textContent)
    ).toEqual(['Mac & <b>Cheese</b>', 'Atomic Components', 'Plain Toast'])
    expect(
      items.map((item) => item.querySelector('link')!.textContent)
    ).toEqual([
      'https://tannerjuby.me/cookbook/mac-and-cheese',
      'https://tannerjuby.me/portfolio/atomic-components',
      'https://tannerjuby.me/cookbook/plain-toast'
    ])
    expect(
      items.map((item) => item.querySelector('description')!.textContent)
    ).toEqual(['Cheesy ]]> and "creamy".', 'A library.', 'Breakfast'])
  })

  it('names itself at /feed and never mentions the old domain', async () => {
    const xml = await (await GET()).text()

    expect(xml).toContain('https://tannerjuby.me/feed')
    expect(xml).not.toContain('tannerjuby.com')
  })

  it('lists 46 recipes and 12 projects as 58 items, newest first across both kinds', async () => {
    // recipes 0 to 13 are on odd days 1 to 27, projects 0 to 11 on even days 2 to 24, the rest of the recipes in 2025
    const day = (n: number) => `2026-01-${String(n).padStart(2, '0')}`
    const recipes = Array.from({ length: 46 }, (_, n) => ({
      ...rows.recipes[1]!,
      id: `r${n}`,
      title: `Recipe ${n}`,
      slug: `recipe-${n}`,
      dateAdded: n < 14 ? day(2 * n + 1) : '2025-06-01'
    }))
    const projects = Array.from({ length: 12 }, (_, n) => ({
      ...rows.projects[0]!,
      id: `p${n}`,
      title: `Project ${n}`,
      slug: `project-${n}`,
      dateAdded: day(2 * n + 2)
    }))

    vi.mocked(getRecipes).mockResolvedValueOnce(recipes as never)
    vi.mocked(getPortfolioItems).mockResolvedValueOnce(projects as never)

    const document = parse(await (await GET()).text())
    const items = [...document.querySelectorAll('item')]
    const links = items.map((item) => item.querySelector('link')!.textContent!)
    const dates = items.map((item) =>
      new Date(item.querySelector('pubDate')!.textContent!).getTime()
    )

    expect(items).toHaveLength(58)
    expect(links.filter((link) => link.includes('/cookbook/'))).toHaveLength(46)
    expect(links.filter((link) => link.includes('/portfolio/'))).toHaveLength(
      12
    )
    expect(
      links.every((link) => link.startsWith('https://tannerjuby.me/'))
    ).toBe(true)
    expect(dates).toEqual(dates.toSorted((a, b) => b - a))
    // the two kinds really are mixed (days 27, 25, 24 are recipe 13, recipe 12, project 11)
    expect(links.slice(0, 3)).toEqual([
      'https://tannerjuby.me/cookbook/recipe-13',
      'https://tannerjuby.me/cookbook/recipe-12',
      'https://tannerjuby.me/portfolio/project-11'
    ])
  })
})
