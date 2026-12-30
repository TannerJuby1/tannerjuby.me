import { describe, expect, it, vi } from 'vitest'

// Only the Notion-backed reads are mocked; the route and builder are real.
vi.mock('../../lib/notion/data', () => ({
  getRecipes: vi.fn<() => Promise<unknown[]>>(async () => [
    { slug: 'mac-and-cheese', lastEditedTime: '2026-03-01T00:00:00.000Z' },
    { slug: '', lastEditedTime: '2026-03-01T00:00:00.000Z' }
  ]),
  getPortfolioItems: vi.fn<() => Promise<unknown[]>>(async () => [
    { slug: 'burnout', lastEditedTime: '2026-02-01T00:00:00.000Z' }
  ])
}))

import { GET } from './route'

describe('GET /sitemap.xml', () => {
  it('is XML listing the static pages and each published row once, on the canonical host', async () => {
    const response = await GET()
    const document = new DOMParser().parseFromString(
      await response.text(),
      'text/xml'
    )
    const locs = [...document.querySelectorAll('loc')].map(
      (loc) => loc.textContent
    )

    expect(response.headers.get('Content-Type')).toMatch(/xml/)
    expect(document.querySelector('parsererror')).toBeNull()
    expect(locs).toEqual([
      'https://tannerjuby.me/',
      'https://tannerjuby.me/cookbook',
      'https://tannerjuby.me/portfolio',
      'https://tannerjuby.me/resume',
      'https://tannerjuby.me/subscribe',
      'https://tannerjuby.me/cookbook/mac-and-cheese',
      'https://tannerjuby.me/portfolio/burnout'
    ])
  })
})
