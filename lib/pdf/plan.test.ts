import assert from 'node:assert/strict'
import test from 'node:test'

import { groupRecipesByType } from '../cookbook/cookbook.ts'
import { buildContents, groupKey } from './plan.ts'

const item = (id: string, title: string, types: string[]) => ({
  id,
  title,
  types
})

test('contents lists each group, then its recipes, with their pages', () => {
  const groups = groupRecipesByType([
    item('1', 'Eggs', ['Breakfast']),
    item('2', 'Waffles', ['Breakfast']),
    item('3', 'Pie', ['Dessert']),
    item('4', 'Rolls', ['Bread'])
  ])
  const pages: Record<string, number> = {
    [groupKey('Bread')]: 3,
    '4': 4,
    [groupKey('Breakfast')]: 5,
    '1': 6,
    '2': 7,
    [groupKey('Dessert')]: 9,
    '3': 10
  }

  assert.deepEqual(
    buildContents(groups, (key) => pages[key] ?? 0),
    [
      { kind: 'group', label: 'Bread', page: 3 },
      { kind: 'recipe', label: 'Rolls', page: 4 },
      { kind: 'group', label: 'Breakfast', page: 5 },
      { kind: 'recipe', label: 'Eggs', page: 6 },
      { kind: 'recipe', label: 'Waffles', page: 7 },
      { kind: 'group', label: 'Dessert', page: 9 },
      { kind: 'recipe', label: 'Pie', page: 10 }
    ]
  )
})

test('a key with no page reads as 0 (the first pass of the two-pass render)', () => {
  const groups = groupRecipesByType([item('1', 'Eggs', ['Breakfast'])])

  assert.deepEqual(
    buildContents(groups, () => 0).map(({ page }) => page),
    [0, 0]
  )
})
