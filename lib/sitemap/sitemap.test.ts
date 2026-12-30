import assert from 'node:assert/strict'
import test from 'node:test'

import type { PortfolioItem, Recipe } from '../notion/types.ts'
import { buildSitemapEntries, buildSitemapXml } from './sitemap.ts'

const recipe = (slug: string, lastEditedTime: string, title = slug) =>
  ({ slug, title, lastEditedTime }) as Recipe
const project = (slug: string, lastEditedTime: string) =>
  ({ slug, lastEditedTime }) as PortfolioItem

test('lists the five static pages first, then recipes and projects with their last edit', () => {
  const entries = buildSitemapEntries(
    [recipe('pie-crust', '2026-03-01T10:00:00.000Z')],
    [project('burnout', '2026-02-02T08:30:00.000Z')]
  )

  assert.deepEqual(entries, [
    { url: 'https://tannerjuby.me/' },
    { url: 'https://tannerjuby.me/cookbook' },
    { url: 'https://tannerjuby.me/portfolio' },
    { url: 'https://tannerjuby.me/resume' },
    { url: 'https://tannerjuby.me/subscribe' },
    {
      url: 'https://tannerjuby.me/cookbook/pie-crust',
      lastmod: '2026-03-01T10:00:00.000Z'
    },
    {
      url: 'https://tannerjuby.me/portfolio/burnout',
      lastmod: '2026-02-02T08:30:00.000Z'
    }
  ])
})

test('skips rows without a slug, since they have no page', () => {
  const urls = buildSitemapEntries(
    [recipe('', '2026-01-01T00:00:00.000Z'), recipe('toast', '2026-01-01')],
    [project('', '2026-01-01T00:00:00.000Z')]
  ).map((entry) => entry.url)

  assert.equal(urls.length, 6)
  assert.ok(urls.includes('https://tannerjuby.me/cookbook/toast'))
})

test('46 recipes and 12 projects make 63 urls, none at an old root slug', () => {
  const recipes = Array.from({ length: 46 }, (_, n) =>
    recipe(`recipe-${n}`, '2026-01-01T00:00:00.000Z')
  )
  const projects = Array.from({ length: 12 }, (_, n) =>
    project(`project-${n}`, '2026-01-01T00:00:00.000Z')
  )
  const urls = buildSitemapEntries(recipes, projects).map((e) => e.url)

  assert.equal(urls.length, 63)
  assert.equal(new Set(urls).size, 63)
  assert.ok(
    urls
      .filter((url) => /recipe-|project-/.test(url))
      .every((url) => /\/(cookbook|portfolio)\/(recipe|project)-/.test(url))
  )
})

test('the XML is a urlset with one url per entry, lastmod only where known', () => {
  const xml = buildSitemapXml([
    { url: 'https://tannerjuby.me/' },
    {
      url: 'https://tannerjuby.me/cookbook/a',
      lastmod: '2026-03-01T10:00:00.000Z'
    }
  ])

  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'))
  assert.ok(
    xml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
  )
  assert.equal(xml.match(/<url>/g)?.length, 2)
  assert.equal(xml.match(/<lastmod>/g)?.length, 1)
  assert.ok(
    xml.includes(
      '<loc>https://tannerjuby.me/cookbook/a</loc><lastmod>2026-03-01T10:00:00.000Z</lastmod>'
    )
  )
})

test('escapes XML characters in urls', () => {
  const xml = buildSitemapXml([{ url: 'https://tannerjuby.me/a&b<c>"d\'' }])

  assert.ok(
    xml.includes(
      '<loc>https://tannerjuby.me/a&amp;b&lt;c&gt;&quot;d&apos;</loc>'
    )
  )
  assert.ok(!xml.includes('a&b'))
})
