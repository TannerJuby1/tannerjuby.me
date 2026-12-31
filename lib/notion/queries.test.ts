import assert from 'node:assert/strict'
import test from 'node:test'

import {
  fetchRecipeLines,
  fetchRecipes,
  fetchResumeEntries,
  fetchSiteImages,
  fetchSiteSettings,
  fetchSkillGroups
} from './queries.ts'

// Stand-in for the Notion API (the only thing mocked here). It records what
// the code asks for and serves pages in two batches to exercise pagination.
const rich = (value: string) => [{ plain_text: value }]
const recipePage = (
  id: string,
  title: string,
  createdTime: string,
  extra: Record<string, unknown> = {}
) => ({
  object: 'page',
  id,
  url: `https://notion.test/${id}`,
  created_time: createdTime,
  last_edited_time: createdTime,
  cover: null,
  icon: null,
  properties: { Name: { type: 'title', title: rich(title) }, ...extra }
})

function fakeClient(schemaProperties: string[], pages: unknown[]) {
  const queries: Array<Record<string, unknown>> = []

  const client = {
    dataSources: {
      retrieve: async () => ({
        object: 'data_source',
        title: [],
        properties: Object.fromEntries(
          schemaProperties.map((name) => [name, {}])
        )
      }),
      query: async (args: Record<string, unknown>) => {
        queries.push(args)
        const half = Math.ceil(pages.length / 2)
        const first = args.start_cursor === undefined
        return {
          object: 'list',
          results: first ? pages.slice(0, half) : pages.slice(half),
          next_cursor: first && pages.length > 1 ? 'cursor-2' : null,
          has_more: first && pages.length > 1
        }
      }
    }
  }

  return { client: client as never, queries }
}

test('requests only properties the data source has, so optional columns cannot break a query', async () => {
  const { client, queries } = fakeClient(
    ['Name', 'Overview', 'Tags'],
    [recipePage('a', 'Pie', '2026-01-01T00:00:00.000Z')]
  )

  await fetchRecipes(client, 'ds')

  assert.deepEqual(queries[0]?.filter_properties, ['Name', 'Overview', 'Tags'])
})

test('requests Slug and Published once the columns exist', async () => {
  const { client, queries } = fakeClient(
    ['Name', 'Slug', 'Published', 'Other'],
    [recipePage('a', 'Pie', '2026-01-01T00:00:00.000Z')]
  )

  await fetchRecipes(client, 'ds')

  assert.deepEqual(queries[0]?.filter_properties, ['Name', 'Slug', 'Published'])
})

test('asks for Original Author only once the column exists', async () => {
  const rows = [recipePage('a', 'Pie', '2026-01-01T00:00:00.000Z')]
  const before = fakeClient(['Name'], rows)
  await fetchRecipes(before.client, 'ds')
  assert.deepEqual(before.queries[0]?.filter_properties, ['Name'])

  const after = fakeClient(['Name', 'Original Author'], rows)
  await fetchRecipes(after.client, 'ds')
  assert.deepEqual(after.queries[0]?.filter_properties, [
    'Name',
    'Original Author'
  ])
})

test('asks for Cover image only once the column exists, and a row with an uploaded image has a cover', async () => {
  const upload = {
    'Cover image': {
      type: 'files',
      files: [
        {
          name: 'c.webp',
          type: 'file',
          file: { url: 'https://files.example/c.webp?sig=1' }
        }
      ]
    }
  }
  const before = fakeClient(
    ['Name'],
    [recipePage('a', 'Pie', '2026-01-01T00:00:00.000Z')]
  )
  await fetchRecipes(before.client, 'ds')
  assert.deepEqual(before.queries[0]?.filter_properties, ['Name'])

  const after = fakeClient(
    ['Name', 'Cover image'],
    [
      recipePage('a', 'Pie', '2026-01-01T00:00:00.000Z', upload),
      recipePage('b', 'Tart', '2025-01-01T00:00:00.000Z')
    ]
  )
  const recipes = await fetchRecipes(after.client, 'ds')

  assert.deepEqual(after.queries[0]?.filter_properties, ['Name', 'Cover image'])
  assert.deepEqual(
    recipes.map((r) => [r.title, r.hasCover]),
    [
      ['Pie', true],
      ['Tart', false]
    ]
  )
})

test('reads every batch, drops unpublished pages, newest first by Date added', async () => {
  const published = { Published: { type: 'checkbox', checkbox: true } }
  const added = (start: string) => ({
    'Date added': { type: 'date', date: { start } }
  })
  const { client, queries } = fakeClient(
    ['Name', 'Published'],
    [
      recipePage('old', 'Old', '2026-06-01T00:00:00.000Z', {
        ...published,
        ...added('2022-05-05')
      }),
      recipePage('draft', 'Draft', '2026-06-01T00:00:00.000Z', {
        Published: { type: 'checkbox', checkbox: false }
      }),
      recipePage('new', 'New', '2025-01-01T00:00:00.000Z', {
        ...published,
        ...added('2024-03-08')
      })
    ]
  )

  const recipes = await fetchRecipes(client, 'ds')

  assert.equal(queries.length, 2)
  assert.deepEqual(
    recipes.map((recipe) => recipe.id),
    ['new', 'old']
  )
})

test('site settings come from the first entry; an empty data source is an error', async () => {
  const { client } = fakeClient(
    ['Name', 'Headline'],
    [
      recipePage('main', 'Main', '2026-01-01T00:00:00.000Z', {
        Headline: { type: 'rich_text', rich_text: rich('Hello') }
      })
    ]
  )
  const empty = fakeClient(['Name'], [])

  assert.equal((await fetchSiteSettings(client, 'ds')).headline, 'Hello')
  await assert.rejects(
    () => fetchSiteSettings(empty.client, 'ds'),
    /no entries/
  )
})

test('site images ask Notion for the avatar and hero images only', async () => {
  const file = (name: string) => ({
    name,
    type: 'file',
    file: {
      url: `https://files.example/${name}`,
      expiry_time: '2026-12-29T10:00:00.000Z'
    }
  })
  const { client, queries } = fakeClient(
    ['Name', 'Headline', 'Avatar', 'Hero Images'],
    [
      recipePage('s', 'Site', '2026-01-01T00:00:00.000Z', {
        Avatar: { type: 'files', files: [file('me.jpg')] },
        'Hero Images': { type: 'files', files: [file('a.jpg'), file('b.jpg')] }
      })
    ]
  )

  const images = await fetchSiteImages(client, 'ds')

  assert.deepEqual(queries[0]?.filter_properties, ['Avatar', 'Hero Images'])
  assert.equal(images.avatar?.url, 'https://files.example/me.jpg')
  assert.deepEqual(
    images.heroImages.map((image) => image.url),
    ['https://files.example/a.jpg', 'https://files.example/b.jpg']
  )
})

test('recipe lines request only the columns the table has, so a missing Variant cannot break the site', async () => {
  const { client, queries } = fakeClient(
    ['Name', 'Recipe', 'Ingredient', 'Quantity', 'Scales'],
    []
  )

  await fetchRecipeLines(client, 'ds')

  assert.deepEqual(queries[0]?.filter_properties, [
    'Name',
    'Recipe',
    'Ingredient',
    'Quantity',
    'Scales'
  ])
})

test('resume entries and skill groups come back in Order', async () => {
  const entry = (id: string, order: number) =>
    recipePage(id, id, '2026-01-01T00:00:00.000Z', {
      Order: { type: 'number', number: order }
    })
  const entries = fakeClient(
    ['Name', 'Order'],
    [entry('third', 3), entry('first', 1), entry('second', 2)]
  )
  const skills = fakeClient(['Name', 'Order'], [entry('b', 2), entry('a', 1)])

  assert.deepEqual(
    (await fetchResumeEntries(entries.client, 'ds')).map((e) => e.order),
    [1, 2, 3]
  )
  assert.deepEqual(
    (await fetchSkillGroups(skills.client, 'ds')).map((g) => g.order),
    [1, 2]
  )
})

test('resume entries ask only for columns the table has, and read when optional ones are missing', async () => {
  const { client, queries } = fakeClient(
    ['Role', 'Company', 'Order'],
    [
      recipePage('a', 'a', '2026-01-01T00:00:00.000Z', {
        Order: { type: 'number', number: 1 }
      })
    ]
  )

  const entries = await fetchResumeEntries(client, 'ds')

  assert.deepEqual(queries[0]?.filter_properties, ['Role', 'Company', 'Order'])
  assert.equal(entries.length, 1)
  assert.equal(entries[0]?.kind, 'Work')
  assert.equal(entries[0]?.roleNote, '')
  assert.equal(entries[0]?.linkToPortfolio, false)
  assert.equal(entries[0]?.start, undefined)
})
