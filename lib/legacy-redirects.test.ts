import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import nextConfig from '../next.config.js'
import { getPageSlug } from './notion/slug.ts'

// The old site served every recipe and project at the root (`/<slug>`). Those
// URLs are permanent redirects to the new addresses. The set is closed: new
// rows never had a root URL. Renaming a published row's title or Slug changes
// only its new URL, so the old redirect needs a one-line edit in
// lib/legacy-redirects.json to follow it.
const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), 'utf8')

const redirects = JSON.parse(read('./legacy-redirects.json')) as Record<
  string,
  string
>
const titles = JSON.parse(read('./notion/fixtures/page-titles.json')) as {
  cookbook: string[]
  portfolio: string[]
}

const lines = (path: string) => read(path).split('\n').filter(Boolean)
const notRows = new Set([
  '/',
  '/cookbook',
  '/portfolio',
  '/resume',
  '/tanner-juby'
])
const baseline = [
  ...lines('../docs/baseline/paths.txt').filter((path) => !notRows.has(path)),
  ...lines('../docs/baseline/paths-extra.txt')
]

test('the redirected paths are exactly the 58 baseline content paths', () => {
  assert.equal(baseline.length, 58)
  const byName = (a: string, b: string) => a.localeCompare(b)
  assert.deepEqual(
    Object.keys(redirects).toSorted(byName),
    baseline.toSorted(byName)
  )
})

test('every destination is /cookbook/ or /portfolio/ plus the same slug', () => {
  for (const [source, destination] of Object.entries(redirects)) {
    assert.match(destination, /^\/(cookbook|portfolio)\/[^/]+$/)
    assert.equal(destination.split('/').pop(), source.slice(1))
  }
})

test('recipes go to /cookbook and projects to /portfolio, per the fixture titles', () => {
  const expected = {
    ...Object.fromEntries(
      titles.cookbook.map((title) => {
        const slug = getPageSlug(title)
        return [`/${slug}`, `/cookbook/${slug}`]
      })
    ),
    ...Object.fromEntries(
      titles.portfolio.map((title) => {
        const slug = getPageSlug(title)
        return [`/${slug}`, `/portfolio/${slug}`]
      })
    )
  }

  assert.deepEqual(redirects, expected)
})

test('next.config.js has one permanent redirect per entry, plus /blog and /tanner-juby', async () => {
  const configured = await nextConfig.redirects()
  const bySource = new Map(configured.map((entry) => [entry.source, entry]))

  assert.equal(configured.length, Object.keys(redirects).length + 2)
  assert.ok(configured.every((entry) => entry.permanent === true))
  for (const [source, destination] of Object.entries(redirects)) {
    assert.equal(bySource.get(source)?.destination, destination)
  }
  assert.equal(bySource.get('/blog')?.destination, '/portfolio')
  assert.equal(bySource.get('/tanner-juby')?.destination, '/')
})
