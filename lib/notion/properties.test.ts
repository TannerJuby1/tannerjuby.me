import assert from 'node:assert/strict'
import test from 'node:test'

import type { PageObjectResponse } from '@notionhq/client'

import {
  files,
  isPublished,
  mapIngredient,
  mapPortfolioItem,
  mapRecipe,
  mapRecipeLine,
  mapResumeEntry,
  mapSiteSettings,
  mapSkillGroup,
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
    types: [],
    tags: ['Sourdough', 'Baking'],
    servings: undefined,
    yield: '',
    totalMinutes: undefined,
    sourceUrl: undefined,
    originalAuthor: '',
    hasCover: false,
    icon: '🍞',
    featured: false,
    dateAdded: '2026-01-02',
    lastEditedTime: '2026-03-04T00:00:00.000Z'
  })
})

const notionFile = {
  type: 'file',
  file: {
    url: 'https://prod-files-secure.s3.us-west-2.amazonaws.com/x.jpg?X-Amz-Signature=1',
    expiry_time: '2026-12-29T00:00:00.000Z'
  }
}

test('only a Notion-hosted cover counts: the card never holds the signed URL', () => {
  const props = { Name: { type: 'title', title: rich('Pie') } }
  const withCover = mapRecipe(page(props, { cover: notionFile }))

  assert.equal(withCover.hasCover, true)
  assert.ok(!JSON.stringify(withCover).includes('X-Amz'))
  assert.ok(!JSON.stringify(withCover).includes('amazonaws'))
  assert.equal(mapRecipe(page(props)).hasCover, false)
  assert.equal(
    mapRecipe(
      page(props, {
        cover: { type: 'external', external: { url: 'https://x.test/c.jpg' } }
      })
    ).hasCover,
    false
  )
})

const coverImage = (...items: unknown[]) => ({
  type: 'files',
  files: items
})
const hostedImage = {
  name: 'cover.webp',
  type: 'file',
  file: {
    url: 'https://prod-files-secure.s3.us-west-2.amazonaws.com/y.webp?X-Amz-Signature=2',
    expiry_time: '2026-12-29T00:00:00.000Z'
  }
}
const linkedImage = {
  name: 'elsewhere.jpg',
  type: 'external',
  external: { url: 'https://x.test/c.jpg' }
}

test('a Notion-hosted file in Cover image is the cover, without holding its signed URL', () => {
  const props = {
    Name: { type: 'title', title: rich('Pie') },
    'Cover image': coverImage(hostedImage)
  }

  for (const mapped of [
    mapRecipe(page(props)),
    mapPortfolioItem(page(props))
  ]) {
    assert.equal(mapped.hasCover, true)
    assert.ok(!JSON.stringify(mapped).includes('amazonaws'))
    assert.ok(!JSON.stringify(mapped).includes('X-Amz'))
  }
})

test('a linked or empty Cover image is no cover, and the page cover still counts as before', () => {
  const name = { Name: { type: 'title', title: rich('Pie') } }

  for (const mapper of [mapRecipe, mapPortfolioItem]) {
    assert.equal(
      mapper(page({ ...name, 'Cover image': coverImage(linkedImage) }))
        .hasCover,
      false
    )
    assert.equal(
      mapper(page({ ...name, 'Cover image': coverImage() })).hasCover,
      false
    )
    // a column of the wrong type reads as empty
    assert.equal(
      mapper(page({ ...name, 'Cover image': { type: 'checkbox' } })).hasCover,
      false
    )
    // empty property, hosted page cover: still a cover
    assert.equal(
      mapper(
        page({ ...name, 'Cover image': coverImage() }, { cover: notionFile })
      ).hasCover,
      true
    )
  }
})

test('a portfolio item reads its cover the same way', () => {
  const props = { Name: { type: 'title', title: rich('Atomic') } }

  assert.equal(
    mapPortfolioItem(page(props, { cover: notionFile })).hasCover,
    true
  )
  assert.equal(mapPortfolioItem(page(props)).hasCover, false)
  assert.ok(
    !JSON.stringify(
      mapPortfolioItem(page(props, { cover: notionFile }))
    ).includes('amazonaws')
  )
})

test('a recipe reads its Type multi-select, and a missing Type is empty', () => {
  const name = { Name: { type: 'title', title: rich('Pie') } }
  const typed = mapRecipe(
    page({
      ...name,
      Type: {
        type: 'multi_select',
        multi_select: [{ name: 'Dessert' }, { name: 'Breakfast' }]
      }
    })
  )

  assert.deepEqual(typed.types, ['Dessert', 'Breakfast'])
  assert.deepEqual(mapRecipe(page(name)).types, [])
})

test('a Type property of the wrong kind reads as empty instead of throwing', () => {
  const name = { Name: { type: 'title', title: rich('Pie') } }

  for (const wrong of [
    { type: 'select', select: { name: 'Dinner' } },
    { type: 'rich_text', rich_text: rich('Dinner') },
    { type: 'title', title: rich('Dinner') },
    { type: 'checkbox', checkbox: true },
    { type: 'multi_select', multi_select: [] }
  ]) {
    assert.deepEqual(mapRecipe(page({ ...name, Type: wrong })).types, [])
  }
})

test('a Type option outside the fixed list is kept as is, never dropped', () => {
  const recipe = mapRecipe(
    page({
      Name: { type: 'title', title: rich('Pie') },
      Type: {
        type: 'multi_select',
        multi_select: [{ name: 'Brunch' }, { name: 'Dinner' }]
      }
    })
  )

  assert.deepEqual(recipe.types, ['Brunch', 'Dinner'])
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

test('ingredient: aliases are split, category defaults, parent is the first relation', () => {
  const ingredient = mapIngredient(
    page({
      Name: { type: 'title', title: rich('Green onion') },
      Category: { type: 'select', select: { name: 'Produce' } },
      Aliases: {
        type: 'rich_text',
        rich_text: rich('scallion; spring onion ;')
      },
      'Type of': { type: 'relation', relation: [{ id: 'parent-1' }] }
    })
  )
  const bare = mapIngredient(
    page({ Name: { type: 'title', title: rich('Water') } })
  )

  assert.deepEqual(ingredient, {
    id: 'page-1',
    name: 'Green onion',
    category: 'Produce',
    aliases: ['scallion', 'spring onion'],
    parentId: 'parent-1'
  })
  assert.equal(bare.category, 'Other')
  assert.deepEqual(bare.aliases, [])
  assert.equal(bare.parentId, undefined)
})

test('recipe line: relations, numbers, measure, variant and flags', () => {
  const result = mapRecipeLine(
    page({
      Recipe: { type: 'relation', relation: [{ id: 'recipe-1' }] },
      Ingredient: { type: 'relation', relation: [{ id: 'ing-1' }] },
      Order: { type: 'number', number: 4 },
      Quantity: { type: 'number', number: 1.5 },
      'Quantity max': { type: 'number', number: null },
      Unit: { type: 'select', select: { name: 'tbsp' } },
      Grams: { type: 'number', number: 13 },
      Variant: { type: 'rich_text', rich_text: rich('coarse') },
      Measure: { type: 'rich_text', rich_text: rich('') },
      Scales: { type: 'checkbox', checkbox: true },
      Raw: {
        type: 'rich_text',
        rich_text: rich('1 1/2 tbsp (13 grams) poppy seeds')
      }
    })
  )

  assert.equal(result.recipeId, 'recipe-1')
  assert.equal(result.ingredientId, 'ing-1')
  assert.deepEqual(
    [
      result.order,
      result.quantity,
      result.quantityMax,
      result.unit,
      result.grams
    ],
    [4, 1.5, undefined, 'tbsp', 13]
  )
  assert.equal(result.variant, 'coarse')
  assert.equal(result.measure, undefined)
  assert.deepEqual([result.scales, result.alternative], [true, false])
})

test('recipe line: a missing relation reads as empty so the join can skip it', () => {
  const result = mapRecipeLine(page({}))

  assert.equal(result.recipeId, '')
  assert.equal(result.ingredientId, '')
  assert.equal(result.scales, false)
})

test('recipe gains servings, yield, total time and source', () => {
  const recipe = mapRecipe(
    page({
      Name: { type: 'title', title: rich('Muffins') },
      Servings: { type: 'number', number: 12 },
      Yield: { type: 'rich_text', rich_text: rich('12 muffins') },
      'Total time (min)': { type: 'number', number: 45 },
      'Source URL': { type: 'url', url: 'https://example.com/r' }
    })
  )

  assert.deepEqual(
    [recipe.servings, recipe.yield, recipe.totalMinutes, recipe.sourceUrl],
    [12, '12 muffins', 45, 'https://example.com/r']
  )
})

test('recipe original author: the select name, empty when unset, missing or another type', () => {
  const author = (property?: unknown) =>
    mapRecipe(
      page({
        Name: { type: 'title', title: rich('Pie') },
        ...(property ? { 'Original Author': property } : {})
      })
    ).originalAuthor

  assert.equal(
    author({ type: 'select', select: { name: 'Grandma June' } }),
    'Grandma June'
  )
  assert.equal(author({ type: 'select', select: null }), '')
  assert.equal(author(), '')
  assert.equal(
    author({ type: 'rich_text', rich_text: rich('Grandma June') }),
    ''
  )
})

test('resume entry and skill group', () => {
  const entry = mapResumeEntry(
    page({
      Role: { type: 'title', title: rich('Senior Software Engineer') },
      Kind: { type: 'select', select: { name: 'Work' } },
      Company: { type: 'rich_text', rich_text: rich('DEPT') },
      Start: {
        type: 'date',
        date: { start: '2018-03-01', end: null, time_zone: null }
      },
      End: { type: 'date', date: null },
      'Link to portfolio': { type: 'checkbox', checkbox: true },
      Order: { type: 'number', number: 2 }
    })
  )
  const skills = mapSkillGroup(
    page({
      Group: { type: 'title', title: rich('Backend') },
      Items: {
        type: 'rich_text',
        rich_text: rich(
          'Ruby on Rails; PostgreSQL ; API Design (REST, OpenAPI)'
        )
      },
      Order: { type: 'number', number: 3 }
    })
  )

  assert.deepEqual(
    [
      entry.role,
      entry.kind,
      entry.company,
      entry.start,
      entry.end,
      entry.linkToPortfolio,
      entry.order
    ],
    [
      'Senior Software Engineer',
      'Work',
      'DEPT',
      '2018-03-01',
      undefined,
      true,
      2
    ]
  )
  assert.deepEqual(skills.items, [
    'Ruby on Rails',
    'PostgreSQL',
    'API Design (REST, OpenAPI)'
  ])
  assert.equal(skills.order, 3)
})

test('site settings: resume header fields', () => {
  const settings = mapSiteSettings(
    page({
      Title: {
        type: 'rich_text',
        rich_text: rich('Senior Software Engineer · Denver, CO')
      },
      Summary: { type: 'rich_text', rich_text: rich('Twelve years.') },
      Phone: { type: 'phone_number', phone_number: '(307) 680-4269' },
      'Resume PDF': { type: 'url', url: 'https://drive.example/file' }
    })
  )
  const empty = mapSiteSettings(
    page({ Phone: { type: 'phone_number', phone_number: null } })
  )

  assert.deepEqual(
    [settings.title, settings.summary, settings.phone, settings.resumePdf],
    [
      'Senior Software Engineer · Denver, CO',
      'Twelve years.',
      '(307) 680-4269',
      'https://drive.example/file'
    ]
  )
  assert.equal(empty.phone, undefined)
})
