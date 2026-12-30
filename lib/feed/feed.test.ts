import assert from 'node:assert/strict'
import test from 'node:test'

import type { PortfolioItem, Recipe } from '../notion/types.ts'
import { buildFeedItems, buildFeedXml, feedSite } from './feed.ts'

const recipe = (overrides: Partial<Recipe>): Recipe => ({
  id: 'r',
  title: 'Recipe',
  slug: 'recipe',
  overview: '',
  tags: [],
  types: [],
  yield: '',
  hasCover: false,
  featured: false,
  dateAdded: '2026-01-01',
  lastEditedTime: '2026-01-01T00:00:00.000Z',
  ...overrides
})

const project = (overrides: Partial<PortfolioItem>): PortfolioItem => ({
  id: 'p',
  title: 'Project',
  slug: 'project',
  types: [],
  tags: [],
  timeline: '',
  project: '',
  summary: '',
  hasCover: false,
  featured: false,
  dateAdded: '2026-01-01',
  lastEditedTime: '2026-01-01T00:00:00.000Z',
  ...overrides
})

test('the site is the canonical https domain', () => {
  assert.equal(feedSite, 'https://tannerjuby.me')
})

test('recipes and projects are merged newest first, with absolute permanent URLs', () => {
  const items = buildFeedItems(
    [
      recipe({
        title: 'Old Bread',
        slug: 'old-bread',
        dateAdded: '2025-03-01'
      }),
      recipe({ title: 'New Soup', slug: 'new-soup', dateAdded: '2026-06-10' })
    ],
    [
      project({
        title: 'Mid Project',
        slug: 'mid-project',
        dateAdded: '2026-02-05'
      })
    ]
  )

  assert.deepEqual(
    items.map(({ title, url, date }) => ({ title, url, date })),
    [
      {
        title: 'New Soup',
        url: 'https://tannerjuby.me/cookbook/new-soup',
        date: '2026-06-10T00:00:00.000Z'
      },
      {
        title: 'Mid Project',
        url: 'https://tannerjuby.me/portfolio/mid-project',
        date: '2026-02-05T00:00:00.000Z'
      },
      {
        title: 'Old Bread',
        url: 'https://tannerjuby.me/cookbook/old-bread',
        date: '2025-03-01T00:00:00.000Z'
      }
    ]
  )
})

test('the description is the overview or summary, else the tag list, else empty', () => {
  const items = buildFeedItems(
    [
      recipe({
        slug: 'a',
        overview: 'Crusty.',
        tags: ['Bread'],
        dateAdded: '2026-01-04'
      }),
      recipe({
        slug: 'b',
        types: ['Dinner'],
        tags: ['Pasta'],
        dateAdded: '2026-01-03'
      }),
      recipe({ slug: 'c', dateAdded: '2026-01-02' })
    ],
    [
      project({
        slug: 'd',
        summary: 'A library.',
        tags: ['React'],
        dateAdded: '2026-01-05'
      })
    ]
  )

  assert.deepEqual(
    items.map((item) => item.description),
    ['A library.', 'Crusty.', 'Dinner, Pasta', '']
  )
})

test('a row with no slug has no page to link to, so it is left out', () => {
  const items = buildFeedItems(
    [recipe({ slug: '' })],
    [project({ slug: 'ok' })]
  )

  assert.deepEqual(
    items.map((item) => item.url),
    ['https://tannerjuby.me/portfolio/ok']
  )
})

test('items that share a date keep a stable order', () => {
  const rows = [
    recipe({ title: 'B', slug: 'b' }),
    recipe({ title: 'A', slug: 'a' })
  ]

  assert.deepEqual(
    buildFeedItems(rows, []).map((item) => item.title),
    ['A', 'B']
  )
})

test('text goes into CDATA with its end marker split, links are entity-escaped, and characters XML cannot hold are dropped', () => {
  const xml = buildFeedXml(
    buildFeedItems(
      [
        recipe({
          title: 'Mac & <b>Cheese</b> ]]> "quoted"\u0008',
          slug: 'mac&cheese',
          overview: '<script>alert(1)</script>'
        })
      ],
      []
    )
  )

  // inside CDATA, markup is text; the `]]>` inside the title cannot end it early
  assert.ok(
    xml.includes('<![CDATA[Mac & <b>Cheese</b> ]]]]><![CDATA[> "quoted"]]>')
  )
  assert.ok(xml.includes('<![CDATA[<script>alert(1)</script>]]>'))
  assert.ok(!xml.includes('\u0008'))
  assert.ok(xml.includes('https://tannerjuby.me/cookbook/mac&amp;cheese'))
  assert.ok(!xml.includes('tannerjuby.com'))
  assert.ok(xml.startsWith('<?xml'))
})
