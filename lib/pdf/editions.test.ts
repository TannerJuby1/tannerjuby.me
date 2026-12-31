import assert from 'node:assert/strict'
import test from 'node:test'

import type { Recipe } from '../notion/types.ts'
import {
  availableEditions,
  editions,
  familyAuthors,
  selectRecipes
} from './editions.ts'

const recipe = (id: string, originalAuthor: string): Recipe => ({
  id,
  title: id,
  slug: id,
  overview: '',
  types: [],
  tags: [],
  yield: '',
  originalAuthor,
  hasCover: false,
  featured: false,
  dateAdded: '2026-01-01',
  lastEditedTime: '2026-01-01T00:00:00.000Z'
})

const byKey = (key: string) => {
  const edition = editions.find((candidate) => candidate.key === key)
  assert.ok(edition, `edition ${key}`)
  return edition
}

test('the three editions have the agreed titles and files', () => {
  assert.deepEqual(
    editions.map(({ key, title, file }) => [key, title, file]),
    [
      ['all', 'The Tanner Juby Cookbook', 'juby-cookbook.pdf'],
      ['family', 'The Juby Family Cookbook', 'juby-family-cookbook.pdf'],
      ['grandma', "Grandma Juby's Cookbook", 'grandma-juby-recipes.pdf']
    ]
  )
})

test('the family list holds the 13 authors of the design', () => {
  assert.equal(familyAuthors.length, 13)
  assert.ok(familyAuthors.includes('Tanner Juby'))
  assert.ok(familyAuthors.includes('Great Grandpa Spires'))
})

test('all takes every recipe, including ones with no author', () => {
  const recipes = [recipe('a', ''), recipe('b', 'Nobody Known')]

  assert.deepEqual(selectRecipes(byKey('all'), recipes), recipes)
})

test('grandma takes only the exact author, trimmed and case-insensitive', () => {
  const recipes = [
    recipe('a', 'Grandma Juby'),
    recipe('b', '  grandma juby '),
    recipe('c', 'Grandma'),
    recipe('d', 'Grandma Juby Jr'),
    recipe('e', 'Tracie Juby'),
    recipe('f', '')
  ]

  assert.deepEqual(
    selectRecipes(byKey('grandma'), recipes).map(({ id }) => id),
    ['a', 'b']
  )
})

test('family takes the 13 authors and nobody else; empty never matches', () => {
  const recipes = [
    recipe('a', 'Tanner Juby'),
    recipe('b', 'GREAT GRANDMA SPIRES'),
    recipe('c', 'Holly Anne'),
    recipe('d', 'Holly'),
    recipe('e', 'Someone From Outside'),
    recipe('f', '')
  ]

  assert.deepEqual(
    selectRecipes(byKey('family'), recipes).map(({ id }) => id),
    ['a', 'b', 'c']
  )
})

test('availableEditions leaves out editions with no recipe', () => {
  assert.deepEqual(
    availableEditions([recipe('a', 'Tracie Juby')]).map(({ key }) => key),
    ['all', 'family']
  )
  assert.deepEqual(
    availableEditions([recipe('a', 'Grandma Juby')]).map(({ key }) => key),
    ['all', 'family', 'grandma']
  )
  assert.deepEqual(
    availableEditions([recipe('a', 'Outsider')]).map(({ key }) => key),
    ['all']
  )
  assert.deepEqual(availableEditions([]), [])
})
