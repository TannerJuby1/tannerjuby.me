import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import {
  cookbookPath,
  getRecipePath,
  getPagePath,
  getPageSlug,
  getProjectPath,
  portfolioIndexPath,
  resumePath,
  siteOwnedPageIds,
  withoutSiteOwnedPages,
  normalizeTitle
} from './slug.ts'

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

test('every portfolio title maps to one of the 12 known /portfolio/<slug> paths, with no collisions', () => {
  // Written by hand from the live site's project pages, not from the code under test.
  const expected = [
    '/portfolio/asu-analytics-portal',
    '/portfolio/atomic-components',
    '/portfolio/burnout',
    '/portfolio/contextual-chat-system',
    '/portfolio/developers-mentoring-other-developers',
    '/portfolio/dynamic-pipelines',
    '/portfolio/ios-and-android-apps',
    '/portfolio/opportunities-and-needs',
    '/portfolio/problem-statements',
    '/portfolio/raising-canes-marketing-website',
    '/portfolio/the-parable-of-the-oranges',
    '/portfolio/token-event'
  ]
  const actual = titles.portfolio.map((title) =>
    getProjectPath(getPageSlug(title))
  )

  assert.equal(new Set(actual).size, actual.length)
  assert.deepEqual([...actual].sort(), expected)
})

test('the portfolio index lives at /portfolio, and project paths sit under it', () => {
  assert.equal(portfolioIndexPath, '/portfolio')
  assert.ok(getProjectPath('barbacoa').startsWith(`${portfolioIndexPath}/`))
})

test('getProjectPath nests a project under /portfolio, its permanent address', () => {
  assert.equal(getProjectPath('barbacoa'), '/portfolio/barbacoa')
  assert.equal(
    getProjectPath('asu-analytics-portal'),
    '/portfolio/asu-analytics-portal'
  )
})

test('the cookbook index lives at /cookbook and getRecipePath gives the current recipe URL', () => {
  assert.equal(cookbookPath, '/cookbook')
  assert.equal(getRecipePath('barbacoa'), '/cookbook/barbacoa')
  assert.equal(getRecipePath('beef-roll'), '/cookbook/beef-roll')
})

test('getPagePath puts a slug at the site root, where the live pages are served', () => {
  assert.equal(getPagePath('barbacoa'), '/barbacoa')
  assert.equal(getPagePath('asu-analytics-portal'), '/asu-analytics-portal')
})

test('the pages the new site owns are the static route paths without their slash', () => {
  assert.deepEqual(
    siteOwnedPageIds,
    [cookbookPath, portfolioIndexPath, resumePath].map((path) => path.slice(1))
  )
  assert.deepEqual([...siteOwnedPageIds].sort(), [
    'cookbook',
    'portfolio',
    'resume'
  ])
})

test('withoutSiteOwnedPages drops only the site-owned ids and keeps the order', () => {
  assert.deepEqual(
    withoutSiteOwnedPages([
      'beef-roll',
      'cookbook',
      'portfolio',
      'barbacoa',
      'resume'
    ]),
    ['beef-roll', 'barbacoa']
  )
  assert.deepEqual(withoutSiteOwnedPages([]), [])
})
