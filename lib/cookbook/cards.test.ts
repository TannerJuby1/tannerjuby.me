import assert from 'node:assert/strict'
import test from 'node:test'

import type { Ingredient, Recipe, RecipeLine } from '../notion/types.ts'
import { buildRecipeCards } from './cards.ts'

const recipe = (id: string, overrides: Partial<Recipe> = {}): Recipe => ({
  id,
  title: id,
  slug: id,
  overview: '',
  originalAuthor: '',
  tags: [],
  types: [],
  yield: '',
  hasCover: false,
  featured: false,
  dateAdded: '2026-01-01',
  lastEditedTime: '2026-01-01T00:00:00.000Z',
  ...overrides
})

const ingredient = (
  id: string,
  name: string,
  aliases: string[] = []
): Ingredient => ({ id, name, category: 'Produce', aliases })

const line = (
  id: string,
  recipeId: string,
  ingredientId: string
): RecipeLine => ({
  id,
  recipeId,
  ingredientId,
  group: '',
  order: 0,
  variant: '',
  note: 'secret-note',
  scales: true,
  alternative: false,
  raw: '2 raw-line-text'
})

const recipes = [
  recipe('rec-aaa', {
    title: 'Jalapeño Popper Meatballs',
    slug: 'jalapeno-popper-meatballs',
    overview: 'Cheesy.',
    tags: ['Beef'],
    types: ['Dinner'],
    servings: 4,
    totalMinutes: 45,
    icon: '🌶️',
    originalAuthor: 'Tracie Juby',
    hasCover: true,
    sourceUrl: 'https://example.com/source'
  }),
  recipe('rec-bbb', { title: 'Plain Toast', slug: 'plain-toast' })
]
const ingredients = [
  ingredient('ing-111', 'Scallion', ['Green onion']),
  ingredient('ing-222', 'Bread')
]
const lines = [
  line('line-1', 'rec-aaa', 'ing-111'),
  line('line-2', 'rec-bbb', 'ing-222'),
  line('line-3', 'rec-bbb', 'ing-missing')
]

test('cards keep the order of the recipes and only the fields a card shows', () => {
  const cards = buildRecipeCards(recipes, lines, ingredients)

  assert.deepEqual(
    cards.map((card) => card.slug),
    ['jalapeno-popper-meatballs', 'plain-toast']
  )
  assert.deepEqual(Object.keys(cards[0]).sort(), [
    'author',
    'cover',
    'icon',
    'id',
    'overview',
    'searchText',
    'servings',
    'slug',
    'tags',
    'title',
    'totalMinutes',
    'types'
  ])
  assert.equal(cards[0].author, 'Tracie Juby')
  assert.equal(cards[1].author, '')
  assert.equal(cards[0].servings, 4)
  assert.equal(cards[0].totalMinutes, 45)
  assert.equal(cards[0].icon, '🌶️')
  assert.deepEqual(cards[0].types, ['Dinner'])
  assert.deepEqual(cards[0].tags, ['Beef'])
  assert.ok(cards[0].searchText.includes('Dinner'))
})

test('the search text carries ingredient names and aliases of that recipe only', () => {
  const [first, second] = buildRecipeCards(recipes, lines, ingredients)

  assert.ok(first.searchText.includes('Scallion'))
  assert.ok(first.searchText.includes('Green onion'))
  assert.ok(!first.searchText.includes('Bread'))
  assert.ok(second.searchText.includes('Bread'))
  assert.ok(!second.searchText.includes('Scallion'))
})

test('nothing from the recipe lines, ingredient ids, cover or source reaches the client props', () => {
  const json = JSON.stringify(buildRecipeCards(recipes, lines, ingredients))

  for (const hidden of [
    'ing-111',
    'ing-222',
    'ing-missing',
    'line-1',
    'secret-note',
    'raw-line-text',
    'amazonaws',
    'X-Amz',
    'example.com'
  ]) {
    assert.ok(!json.includes(hidden), hidden)
  }
})

test('a recipe with no lines still gets a card', () => {
  const cards = buildRecipeCards([recipe('rec-ccc')], [], ingredients)

  assert.equal(cards.length, 1)
  assert.ok(cards[0].searchText.includes('rec-ccc'))
})

test('a card gets the cover path only for a recipe that has a cover', () => {
  const cards = buildRecipeCards(recipes, lines, ingredients, (item) =>
    item.hasCover ? `/media/page/${item.id}/sig` : undefined
  )

  assert.equal(cards[0].cover, '/media/page/rec-aaa/sig')
  assert.equal(cards[1].cover, undefined)
})
