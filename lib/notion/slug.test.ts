import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { getPagePath, getPageSlug, normalizeTitle } from './slug.ts'

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), 'utf8')

const titles = JSON.parse(read('./fixtures/page-titles.json')) as {
  cookbook: string[]
  portfolio: string[]
}

// Paths served by the live site before the redesign (docs/baseline/paths.txt),
// minus pages that are not database entries.
const livePaths = read('../../docs/baseline/paths.txt')
  .split('\n')
  .filter(Boolean)
const notDatabaseEntries = new Set([
  '/',
  '/cookbook',
  '/portfolio',
  '/resume',
  '/tanner-juby'
])

// Entries that were verified live (HTTP 200) on 2026-12-28 but are missing from
// the old sitemap, which skipped recently added pages.
const liveButNotInSitemap = [
  '/mashed-cauliflower',
  '/pesto-tortellini-zuppa-toscana',
  '/sourdough-banana-bread',
  '/sourdough-pumpkin-cinnamon-roll-focaccia'
]

test('every database title maps to exactly the slugs the live site serves', () => {
  const expected = new Set([
    ...livePaths.filter((path) => !notDatabaseEntries.has(path)),
    ...liveButNotInSitemap
  ])
  const actual = new Set(
    [...titles.cookbook, ...titles.portfolio].map(
      (title) => `/${getPageSlug(title)}`
    )
  )

  const byName = (a: string, b: string) => a.localeCompare(b)

  assert.deepEqual([...actual].sort(byName), [...expected].sort(byName))
})

test('database titles do not collide on a slug', () => {
  const slugs = [...titles.cookbook, ...titles.portfolio].map((title) =>
    getPageSlug(title)
  )

  assert.equal(new Set(slugs).size, slugs.length)
})

test('emoji, slashes, accents and curly quotes are dropped like before', () => {
  assert.equal(normalizeTitle('⭐️ Chicken Enchiladas '), 'chicken-enchiladas')
  assert.equal(
    normalizeTitle('Cod w/ Creamy Spinach Sauce'),
    'cod-w-creamy-spinach-sauce'
  )
  assert.equal(normalizeTitle('Bison Jalapeño Popper'), 'bison-jalapeo-popper')
  assert.equal(normalizeTitle('Raising Cane’s Site'), 'raising-canes-site')
})

test('an explicit Slug property wins over the title; blank falls back', () => {
  assert.equal(getPageSlug('Sourdough Bread', 'my-bread'), 'my-bread')
  assert.equal(getPageSlug('Sourdough Bread', 'My Bread!'), 'my-bread')
  assert.equal(getPageSlug('Sourdough Bread', ''), 'sourdough-bread')
  assert.equal(getPageSlug('Sourdough Bread', undefined), 'sourdough-bread')
  assert.equal(getPageSlug(undefined, undefined), '')
})

test('getPagePath puts a slug at the site root, where the live pages are served', () => {
  assert.equal(getPagePath('barbacoa'), '/barbacoa')
  assert.equal(getPagePath('asu-analytics-portal'), '/asu-analytics-portal')
})
