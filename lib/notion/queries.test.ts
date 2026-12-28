import assert from 'node:assert/strict'
import test from 'node:test'

import {
  fetchFeaturedItems,
  fetchRecipes,
  fetchSiteSettings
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

test('reads every batch, drops unpublished pages, newest first', async () => {
  const published = { Published: { type: 'checkbox', checkbox: true } }
  const { client, queries } = fakeClient(
    ['Name', 'Published'],
    [
      recipePage('old', 'Old', '2025-01-01T00:00:00.000Z', published),
      recipePage('draft', 'Draft', '2026-06-01T00:00:00.000Z', {
        Published: { type: 'checkbox', checkbox: false }
      }),
      recipePage('new', 'New', '2026-03-01T00:00:00.000Z', published)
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

test('featured items: only active ones, by Order, unordered last', async () => {
  const featured = (id: string, active: boolean, order?: number) =>
    recipePage(id, id, '2026-01-01T00:00:00.000Z', {
      Active: { type: 'checkbox', checkbox: active },
      ...(order === undefined
        ? {}
        : { Order: { type: 'number', number: order } })
    })
  const { client } = fakeClient(
    ['Name', 'Active', 'Order'],
    [
      featured('c', true),
      featured('off', false, 1),
      featured('b', true, 2),
      featured('a', true, 1)
    ]
  )

  const items = await fetchFeaturedItems(client, 'ds')

  assert.deepEqual(
    items.map((item) => item.name),
    ['a', 'b', 'c']
  )
})
