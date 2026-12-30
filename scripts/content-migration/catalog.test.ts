import assert from 'node:assert/strict'
import test from 'node:test'

import {
  buildCatalog,
  canonicalize,
  categoryOf,
  displayName
} from './catalog.ts'

const name = (item: string, unit?: string) => canonicalize(item, unit).name

test('spellings of one ingredient merge, with preparation words set aside', () => {
  assert.equal(name('Additional butter'), 'butter')
  assert.equal(name('melted and cooled butter'), 'butter')
  assert.deepEqual(canonicalize('melted and cooled butter').dropped, [
    'melted',
    'cooled'
  ])
  assert.equal(name('very cold unsalted butter'), 'unsalted butter')
  assert.equal(name('Libby’s pure pumpkin'), 'pumpkin puree')
  assert.equal(name('garlic cloves'), 'garlic')
  assert.equal(name('jalapeños'), 'jalapeno')
  assert.equal(
    name('prepared chicken broth made with Better Than Bouillon'),
    'chicken broth'
  )
})

test('different products stay separate: butter, flour, sugars', () => {
  assert.notEqual(name('unsalted butter'), name('salted butter'))
  assert.notEqual(name('bread flour'), name('all-purpose flour'))
  assert.notEqual(name('brown sugar'), name('powdered sugar'))
  assert.notEqual(name('brown sugar'), name('sugar'))
})

test('table salt is just salt', () => {
  assert.equal(name('table salt'), 'salt')
  assert.equal(name('Salt'), 'salt')
  assert.equal(
    buildCatalog(['salt', 'kosher salt']).some((e) => e.name === 'Table salt'),
    false
  )
})

test('canned products keep their form; fresh ones do not', () => {
  assert.equal(name('diced tomatoes', 'can'), 'diced tomatoes')
  assert.equal(name('diced tomatoes'), 'tomato')
})

test('"and" inside a product name is kept', () => {
  assert.equal(name('pork and beans'), 'pork and beans')
})

test('categories follow what you would shop for', () => {
  assert.equal(categoryOf('baking powder'), 'Baking & pantry')
  assert.equal(categoryOf('chicken broth'), 'Baking & pantry')
  assert.equal(categoryOf('chicken breasts'), 'Meat & fish')
  assert.equal(categoryOf('red bell pepper'), 'Produce')
  assert.equal(categoryOf('black pepper'), 'Spices & seasonings')
  assert.equal(categoryOf('unsalted butter'), 'Dairy & eggs')
  assert.equal(categoryOf('peanut butter'), 'Baking & pantry')
  assert.equal(categoryOf('soy sauce'), 'Sauces & condiments')
})

test('the catalog adds parents, links variants and capitalises names', () => {
  const catalog = buildCatalog([
    'unsalted butter',
    'whole-wheat flour',
    'greek yogurt'
  ])
  const byName = Object.fromEntries(catalog.map((entry) => [entry.name, entry]))

  assert.deepEqual(
    Object.keys(byName).sort((a, b) => a.localeCompare(b)),
    [
      'Butter',
      'Flour',
      'Greek yogurt',
      'Unsalted butter',
      'Whole-wheat flour',
      'Yogurt'
    ]
  )
  assert.equal(byName['Unsalted butter']!.parent, 'Butter')
  assert.equal(byName['Whole-wheat flour']!.parent, 'Flour')
  assert.equal(byName['Butter']!.parent, undefined)
  assert.equal(displayName('worcestershire sauce'), 'Worcestershire sauce')
})
