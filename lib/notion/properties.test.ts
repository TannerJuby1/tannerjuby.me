import assert from 'node:assert/strict'
import test from 'node:test'

import type { PageObjectResponse } from '@notionhq/client'

import {
  files,
  isPublished,
  mapPortfolioItem,
  mapRecipe,
  mapSiteSettings,
  text
} from './properties.ts'

// Shaped like pages returned by the official API (version 2026-12-01).
const rich = (value: string) => [{ plain_text: value }]
const page = (
  properties: Record<string, unknown>,
  extra: Record<string, unknown> = {}
) =>
  ({
    object: 'page',
    id: 'page-1',
    created_time: '2026-01-02T00:00:00.000Z',
    last_edited_time: '2026-03-04T00:00:00.000Z',
    cover: null,
    icon: null,
    properties,
    ...extra
  }) as unknown as PageObjectResponse

test('recipe maps title, overview, tags, emoji icon and cover', () => {
  const recipe = mapRecipe(
    page(
      {
        Name: { type: 'title', title: rich('⭐️ Sourdough Bread ') },
        Overview: { type: 'rich_text', rich_text: rich('Crusty') },
        Tags: {
          type: 'multi_select',
          multi_select: [{ name: 'Sourdough' }, { name: 'Baking' }]
        }
      },
      {
        icon: { type: 'emoji', emoji: '🍞' },
        cover: {
          type: 'external',
          external: { url: 'https://example.com/c.jpg' }
        }
      }
    )
  )

  assert.deepEqual(recipe, {
    id: 'page-1',
    title: '⭐️ Sourdough Bread',
    slug: 'sourdough-bread',
    overview: 'Crusty',
    tags: ['Sourdough', 'Baking'],
    coverUrl: 'https://example.com/c.jpg',
    icon: '🍞',
    featured: false,
    dateAdded: '2026-01-02',
    lastEditedTime: '2026-03-04T00:00:00.000Z'
  })
})

test('a Slug property overrides the title-derived slug', () => {
  const recipe = mapRecipe(
    page({
      Name: { type: 'title', title: rich('Sourdough Bread') },
      Slug: { type: 'rich_text', rich_text: rich('bread') }
    })
  )

  assert.equal(recipe.slug, 'bread')
})

test('missing or retyped properties read as empty instead of throwing', () => {
  const recipe = mapRecipe(
    page({
      Name: { type: 'title', title: rich('Pie') },
      Tags: { type: 'rich_text', rich_text: rich('not tags any more') }
    })
  )

  assert.deepEqual(recipe.tags, [])
  assert.equal(recipe.overview, '')
  assert.equal(text(undefined), '')
})

test('portfolio item maps type, tags, links and dates', () => {
  const item = mapPortfolioItem(
    page({
      Name: { type: 'title', title: rich('Dynamic Pipelines') },
      Type: { type: 'multi_select', multi_select: [{ name: 'My Projects' }] },
      Tags: { type: 'multi_select', multi_select: [{ name: 'ETL' }] },
      Timeline: { type: 'rich_text', rich_text: rich('2023') },
      Project: { type: 'rich_text', rich_text: rich('Acme') },
      'Project URL': { type: 'url', url: 'https://example.com' }
    })
  )

  assert.equal(item.slug, 'dynamic-pipelines')
  assert.deepEqual(item.types, ['My Projects'])
  assert.equal(item.projectUrl, 'https://example.com')
  assert.equal(item.dateAdded, '2026-01-02')
  assert.equal(item.featured, false)
  assert.equal(item.summary, '')
})

test('pages without a Published checkbox stay visible; unchecked hides', () => {
  const none = page({ Name: { type: 'title', title: rich('A') } })
  const on = page({ Published: { type: 'checkbox', checkbox: true } })
  const off = page({ Published: { type: 'checkbox', checkbox: false } })

  assert.deepEqual(
    [isPublished(none), isPublished(on), isPublished(off)],
    [true, true, false]
  )
})

test('files keep order and tell Notion-hosted files from external ones', () => {
  const result = files({
    type: 'files',
    files: [
      {
        name: 'a.jpg',
        type: 'file',
        file: { url: 'https://s3/a', expiry_time: '2026-01-01T01:00:00.000Z' }
      },
      { name: 'b.jpg', type: 'external', external: { url: 'https://cdn/b' } }
    ]
  } as never)

  assert.deepEqual(result, [
    {
      name: 'a.jpg',
      url: 'https://s3/a',
      expiresAt: '2026-01-01T01:00:00.000Z',
      isExternal: false
    },
    { name: 'b.jpg', url: 'https://cdn/b', isExternal: true }
  ])
})

test('site settings: first avatar, ordered hero images, defaults', () => {
  const file = (name: string) => ({
    name,
    type: 'file',
    file: { url: `https://s3/${name}`, expiry_time: 'x' }
  })
  const settings = mapSiteSettings(
    page({
      Headline: { type: 'rich_text', rich_text: rich('Hi') },
      Email: { type: 'email', email: null },
      GitHub: { type: 'url', url: 'https://github.com/x' },
      Avatar: { type: 'files', files: [file('me.jpg'), file('other.jpg')] },
      'Hero Images': {
        type: 'files',
        files: [file('1.jpg'), file('2.jpg'), file('3.jpg')]
      }
    })
  )

  assert.equal(settings.headline, 'Hi')
  assert.equal(settings.email, undefined)
  assert.equal(settings.openToWork, false)
  assert.equal(settings.avatar?.name, 'me.jpg')
  assert.deepEqual(
    settings.heroImages.map((image) => image.name),
    ['1.jpg', '2.jpg', '3.jpg']
  )
})

test('Date added wins over the page creation date for ordering', () => {
  const dated = mapRecipe(
    page({
      Name: { type: 'title', title: rich('Old favourite') },
      'Date added': {
        type: 'date',
        date: { start: '2022-11-09', end: null, time_zone: null }
      }
    })
  )
  const undated = mapRecipe(
    page({ Name: { type: 'title', title: rich('New') } })
  )

  assert.equal(dated.dateAdded, '2022-11-09')
  assert.equal(undated.dateAdded, '2026-01-02')
})

test('Featured is a checkbox on recipes and portfolio items, off by default', () => {
  const on = {
    Name: { type: 'title', title: rich('X') },
    Featured: { type: 'checkbox', checkbox: true }
  }
  const off = { Name: { type: 'title', title: rich('X') } }

  assert.equal(mapRecipe(page(on)).featured, true)
  assert.equal(mapPortfolioItem(page(on)).featured, true)
  assert.equal(mapRecipe(page(off)).featured, false)
  assert.equal(mapPortfolioItem(page(off)).featured, false)
})
