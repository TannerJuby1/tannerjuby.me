import assert from 'node:assert/strict'
import test from 'node:test'

import type { Ingredient, RecipeLine } from '../notion/types.ts'
import {
  groupLines,
  indexIngredients,
  ingredientAncestors,
  linesForRecipe
} from './ingredients.ts'

const ingredient = (
  id: string,
  name: string,
  parentId?: string
): Ingredient => ({
  id,
  name,
  category: 'Other',
  aliases: [],
  parentId
})
const line = (
  id: string,
  recipeId: string,
  ingredientId: string,
  order: number,
  group = ''
): RecipeLine => ({
  id,
  recipeId,
  ingredientId,
  group,
  order,
  variant: '',
  note: '',
  scales: true,
  alternative: false,
  raw: ''
})

const catalog = indexIngredients([
  ingredient('butter', 'Butter'),
  ingredient('unsalted', 'Unsalted butter', 'butter'),
  ingredient('brown', 'Brown sugar', 'sugar'),
  ingredient('sugar', 'Sugar'),
  ingredient('flour', 'Flour')
])

test('a recipe gets only its own lines, in the order written', () => {
  const lines = [
    line('c', 'r1', 'flour', 3),
    line('a', 'r1', 'butter', 1),
    line('x', 'r2', 'sugar', 1),
    line('b', 'r1', 'sugar', 2)
  ]

  assert.deepEqual(
    linesForRecipe('r1', lines, catalog).map((r) => r.line.id),
    ['a', 'b', 'c']
  )
  assert.deepEqual(linesForRecipe('missing', lines, catalog), [])
})

test('a line whose ingredient cannot be read is skipped instead of shown blank', () => {
  const lines = [line('a', 'r1', 'butter', 1), line('b', 'r1', 'ghost', 2)]

  assert.deepEqual(
    linesForRecipe('r1', lines, catalog).map((r) => r.line.id),
    ['a']
  )
})

test('sections keep first-appearance order and gather scattered lines', () => {
  const resolved = linesForRecipe(
    'r1',
    [
      line('1', 'r1', 'butter', 1, 'Wet'),
      line('2', 'r1', 'flour', 2, 'Dry'),
      line('3', 'r1', 'sugar', 3, 'Wet')
    ],
    catalog
  )

  assert.deepEqual(
    groupLines(resolved).map((s) => [s.group, s.lines.map((l) => l.line.id)]),
    [
      ['Wet', ['1', '3']],
      ['Dry', ['2']]
    ]
  )
  assert.deepEqual(
    groupLines(
      linesForRecipe('r1', [line('1', 'r1', 'butter', 1)], catalog)
    ).map((s) => s.group),
    ['']
  )
})

test('ancestors run from the ingredient up to its family', () => {
  assert.deepEqual(
    ingredientAncestors('unsalted', catalog).map((i) => i.name),
    ['Unsalted butter', 'Butter']
  )
  assert.deepEqual(
    ingredientAncestors('brown', catalog).map((i) => i.name),
    ['Brown sugar', 'Sugar']
  )
  assert.deepEqual(
    ingredientAncestors('flour', catalog).map((i) => i.name),
    ['Flour']
  )
  assert.deepEqual(ingredientAncestors('nope', catalog), [])
})

test('a parent loop cannot hang the lookup', () => {
  const loop = indexIngredients([
    ingredient('a', 'A', 'b'),
    ingredient('b', 'B', 'a')
  ])

  assert.deepEqual(
    ingredientAncestors('a', loop).map((i) => i.name),
    ['A', 'B']
  )
})
