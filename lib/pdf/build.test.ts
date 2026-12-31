import assert from 'node:assert/strict'
import test from 'node:test'

import type { Block } from '../notion/blocks.ts'
import type { Ingredient, Recipe, RecipeLine } from '../notion/types.ts'
import {
  buildEdition,
  fitToLimit,
  type EditionData,
  type PdfModel,
  type RenderResult
} from './build.ts'
import { editions } from './editions.ts'
import { groupKey } from './plan.ts'

const recipe = (id: string, over: Partial<Recipe>): Recipe => ({
  id,
  title: id,
  slug: id,
  overview: '',
  types: ['Dinner'],
  tags: [],
  yield: '',
  originalAuthor: '',
  hasCover: false,
  featured: false,
  dateAdded: '2026-01-01',
  lastEditedTime: '2026-01-01T00:00:00.000Z',
  ...over
})

const paragraph = (text: string): Block => ({
  type: 'paragraph',
  runs: [{ text }]
})

const butter: Ingredient = {
  id: 'butter',
  name: 'Butter',
  category: '',
  aliases: []
}
const butterLine: RecipeLine = {
  id: 'l1',
  recipeId: 'pie',
  ingredientId: 'butter',
  group: '',
  order: 1,
  quantity: 0.5,
  unit: 'cup',
  variant: '',
  note: '',
  scales: true,
  alternative: false,
  raw: ''
}

const data = (over: Partial<EditionData> = {}): EditionData => ({
  recipes: [
    recipe('waffles', {
      title: 'Waffles',
      types: ['Breakfast'],
      originalAuthor: 'Grandma Juby'
    }),
    recipe('pie', {
      title: 'Apple Pie',
      types: ['Dessert'],
      originalAuthor: 'Grandma Juby',
      totalMinutes: 85,
      servings: 8
    }),
    recipe('eggs', {
      title: 'Eggs',
      types: ['Breakfast'],
      originalAuthor: 'Outsider'
    })
  ],
  lines: [butterLine],
  ingredients: [butter],
  bodies: new Map([['pie', [paragraph('Bake it.')]]]),
  covers: new Map(),
  ...over
})

const edition = (key: string) => {
  const found = editions.find((candidate) => candidate.key === key)
  assert.ok(found)
  return found
}

// A fake layout: cover = page 1, contents = page 2, then one page per group
// heading and one page per recipe, or two when the recipe is "long".
function fakeRenderer() {
  const models: PdfModel[] = []
  const render = async (model: PdfModel): Promise<RenderResult> => {
    models.push(model)
    const pageOf = new Map<string, number>()
    let page = 3

    for (const group of model.groups) {
      pageOf.set(groupKey(group.type), page++)
      for (const item of group.recipes) {
        pageOf.set(item.id, page)
        page += item.title.startsWith('Long') ? 2 : 1
      }
    }

    return { bytes: new Uint8Array(10), pageOf, pages: page - 1 }
  }

  return { models, render }
}

const deps = (render: (model: PdfModel) => Promise<RenderResult>) => ({
  render,
  shrinkCover: async (bytes: Uint8Array) => bytes,
  now: new Date('2026-12-31T15:00:00Z')
})

test('builds only the edition recipes, grouped, with title and fixed date', async () => {
  const { models, render } = fakeRenderer()

  await buildEdition(edition('grandma'), data(), deps(render))
  const model = models.at(-1)

  assert.ok(model)
  assert.equal(model.title, "Grandma Juby's Cookbook")
  assert.equal(model.subtitle, 'Recipes from the Juby family')
  assert.equal(model.date, 'December 31, 2026')
  assert.deepEqual(
    model.groups.map(({ type, recipes }) => [
      type,
      recipes.map(({ id }) => id)
    ]),
    [
      ['Breakfast', ['waffles']],
      ['Dessert', ['pie']]
    ]
  )
})

test('a recipe carries its author, facts, 1x ingredients and instructions', async () => {
  const { models, render } = fakeRenderer()

  await buildEdition(edition('all'), data(), deps(render))
  const pie = models
    .at(-1)
    ?.groups.flatMap(({ recipes }) => recipes)
    .find(({ id }) => id === 'pie')

  assert.equal(pie?.author, 'Grandma Juby')
  assert.equal(pie?.facts, 'Total time 1 h 25 min · Serves 8')
  assert.deepEqual(pie?.ingredients, [{ group: '', lines: ['½ cup butter'] }])
  assert.deepEqual(pie?.body, [{ type: 'paragraph', text: 'Bake it.' }])
})

test('page numbers come from a first pass; a two-page recipe shifts the next', async () => {
  const { models, render } = fakeRenderer()
  const recipes = [
    recipe('a', { title: 'Long Stew' }),
    recipe('b', { title: 'Beans' }),
    recipe('c', { title: 'Cake', types: ['Dessert'] })
  ]
  const result = await buildEdition(
    edition('all'),
    data({ recipes, lines: [], ingredients: [] }),
    deps(render)
  )

  // first pass has no numbers yet, the last pass has the real ones
  assert.ok(models.length >= 2)
  assert.deepEqual(
    models[0]?.contents.map(({ page }) => page),
    [0, 0, 0, 0, 0]
  )
  // Dinner heading p3, Beans p4, Long Stew p5-6, Dessert heading p7, Cake p8
  assert.deepEqual(models.at(-1)?.contents, [
    { kind: 'group', label: 'Dinner', page: 3 },
    { kind: 'recipe', label: 'Beans', page: 4 },
    { kind: 'recipe', label: 'Long Stew', page: 5 },
    { kind: 'group', label: 'Dessert', page: 7 },
    { kind: 'recipe', label: 'Cake', page: 8 }
  ])
  assert.equal(result.pages, 8)
})

test('covers go only to the recipes that have one', async () => {
  const { models, render } = fakeRenderer()
  const photo = new Uint8Array([1, 2, 3])
  const input = data({ covers: new Map([['pie', photo]]) })

  await buildEdition(edition('all'), input, deps(render))
  const covers = models
    .at(-1)
    ?.groups.flatMap(({ recipes }) => recipes)
    .map(({ id, cover }) => [id, cover])

  assert.deepEqual(covers?.sort(), [
    ['eggs', undefined],
    ['pie', photo],
    ['waffles', undefined]
  ])
})

test('fitToLimit tries 600 px, then 360 px, then none, and stops at the first fit', async () => {
  const tried: Array<number | undefined> = []
  const sizes = new Map<number | undefined, number>([
    [600, 5000],
    [360, 3000],
    [undefined, 1000]
  ])
  const result = await fitToLimit(
    async (width) => {
      tried.push(width)
      return { bytes: new Uint8Array(sizes.get(width) ?? 0) }
    },
    4000,
    () => assert.fail('no warning expected')
  )

  assert.deepEqual(tried, [600, 360])
  assert.equal(result.bytes.length, 3000)
})

test('fitToLimit returns the last attempt with a warning when nothing fits', async () => {
  const tried: Array<number | undefined> = []
  const warnings: string[] = []
  const result = await fitToLimit(
    async (width) => {
      tried.push(width)
      return { bytes: new Uint8Array(9000) }
    },
    4000,
    (message) => warnings.push(message)
  )

  assert.deepEqual(tried, [600, 360, undefined])
  assert.equal(result.bytes.length, 9000)
  assert.equal(warnings.length, 1)
  assert.match(warnings[0] ?? '', /9000/)
})

test('fitToLimit leaves a small result alone after one attempt', async () => {
  const tried: Array<number | undefined> = []

  await fitToLimit(async (width) => {
    tried.push(width)
    return { bytes: new Uint8Array(10) }
  })

  assert.deepEqual(tried, [600])
})
