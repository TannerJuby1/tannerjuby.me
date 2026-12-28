import assert from 'node:assert/strict'
import test from 'node:test'

import { parseIngredient, parseIngredientLine } from './ingredient.ts'

// Lines copied from the live recipes (2026-12-28).
const pick = (line: string) => {
  const { raw: _raw, ...rest } = parseIngredient(line)
  return Object.fromEntries(
    Object.entries(rest).filter(([, value]) => value !== undefined)
  )
}

test('quantity, unit, grams and a trailing note', () => {
  assert.deepEqual(pick('8 tbsp (113 grams) butter, room temperature'), {
    item: 'butter',
    quantity: 8,
    unit: 'tbsp',
    grams: 113,
    note: 'room temperature',
    scales: true
  })
})

test('mixed numbers and the unit "large"', () => {
  assert.deepEqual(pick('1 1/2 tbsp (13 grams) poppy seeds'), {
    item: 'poppy seeds',
    quantity: 1.5,
    unit: 'tbsp',
    grams: 13,
    scales: true
  })
  assert.deepEqual(pick('1 large egg (approx. 50 grams without shell)'), {
    item: 'egg',
    quantity: 1,
    unit: 'large',
    grams: 50,
    note: 'without shell',
    scales: true
  })
})

test('ranges in both quantity and grams, with en dashes', () => {
  assert.deepEqual(pick('3–3 1/2 cups (360–420 grams) bread flour'), {
    item: 'bread flour',
    quantity: 3,
    quantityMax: 3.5,
    unit: 'cup',
    grams: 360,
    gramsMax: 420,
    scales: true
  })
  assert.deepEqual(
    pick('2/3 cup (approx. 150–167 grams) active sourdough starter'),
    {
      item: 'active sourdough starter',
      quantity: 0.6667,
      unit: 'cup',
      grams: 150,
      gramsMax: 167,
      scales: true
    }
  )
})

test('grams remarks become notes', () => {
  const result = pick(
    '2 tsp flaky salt (approx. 3–5 grams, depending on brand)'
  )
  assert.equal(result.grams, 3)
  assert.equal(result.gramsMax, 5)
  assert.equal(result.note, 'depending on brand')
  assert.equal(result.item, 'flaky salt')
})

test('thousands separators and the item after a unit-only first segment', () => {
  assert.deepEqual(
    pick('2 cans, 28 oz each (1,588 grams total), pork and beans'),
    {
      item: 'pork and beans',
      quantity: 2,
      unit: 'can',
      grams: 1588,
      note: 'total; 28 oz each',
      scales: true
    }
  )
})

test('a unit-less countable item keeps its name', () => {
  assert.deepEqual(pick('1 jalapeño (approx. 14 grams)'), {
    item: 'jalapeño',
    quantity: 1,
    grams: 14,
    scales: true
  })
})

test('to-taste and as-needed lines do not scale', () => {
  assert.deepEqual(pick('Salt and black pepper, to taste'), {
    item: 'Salt and black pepper',
    note: 'to taste',
    scales: false
  })
  assert.deepEqual(pick('Water, as needed'), {
    item: 'Water',
    note: 'as needed',
    scales: false
  })
  assert.deepEqual(pick('Bacon, as much as desired'), {
    item: 'Bacon',
    note: 'as much as desired',
    scales: false
  })
})

test('"plus" lines with grams scale by weight and keep the measure as a note', () => {
  assert.deepEqual(pick('About 3/4 cup plus 1 tbsp (100 grams) flour'), {
    item: 'flour',
    grams: 100,
    note: '3/4 cup plus 1 tbsp',
    scales: true
  })
  assert.deepEqual(pick('1 tbsp plus 1 tsp (25 grams) honey'), {
    item: 'honey',
    grams: 25,
    note: '1 tbsp plus 1 tsp',
    scales: true
  })
})

test('a "plus" line without grams cannot scale well and is flagged', () => {
  const result = parseIngredient('1 cup plus 2 tbsp milk')

  assert.equal(result.quantity, 1)
  assert.match(result.review ?? '', /without grams/)
})

test('capitalised OR splits into alternative lines that each keep their numbers', () => {
  const lines = parseIngredientLine(
    '1 cup (227 grams) sour cream OR 1 cup (245 grams) buttermilk'
  )

  assert.deepEqual(
    lines.map((l) => [
      l.item,
      l.quantity,
      l.unit,
      l.grams,
      l.alternative ?? false
    ]),
    [
      ['sour cream', 1, 'cup', 227, false],
      ['buttermilk', 1, 'cup', 245, true]
    ]
  )
  assert.equal(
    lines[1]!.raw,
    '1 cup (227 grams) sour cream OR 1 cup (245 grams) buttermilk'
  )
})

test('lowercase "or" inside a name or an equivalent measure is not an alternative', () => {
  assert.equal(
    parseIngredientLine('1/2 cup (100 grams) coffee or espresso').length,
    1
  )
  assert.deepEqual(pick('1/2 stick or 4 tbsp (57 grams) butter'), {
    item: 'butter',
    quantity: 0.5,
    unit: 'stick',
    grams: 57,
    note: 'or 4 tbsp',
    scales: true
  })
})

test('zest, juice and qualifiers move into the note and the quantity is read', () => {
  assert.deepEqual(pick('Zest of 1 large lemon (approx. 6 grams)'), {
    item: 'lemon',
    quantity: 1,
    unit: 'large',
    grams: 6,
    note: 'zest',
    scales: true
  })
  assert.deepEqual(pick('Juice of 1 lemon (approx. 48 grams)'), {
    item: 'lemon',
    quantity: 1,
    grams: 48,
    note: 'juice',
    scales: true
  })
  assert.deepEqual(pick('Heaping 1/2 cup (150 grams) sourdough starter'), {
    item: 'sourdough starter',
    quantity: 0.5,
    unit: 'cup',
    grams: 150,
    note: 'heaping',
    scales: true
  })
})

test('unicode fractions and markdown are cleaned', () => {
  assert.equal(parseIngredient('½ cup **sugar**').quantity, 0.5)
  assert.equal(parseIngredient('1½ cups flour').quantity, 1.5)
})

test('the original line is always kept', () => {
  const line = '3 cloves garlic, minced'
  const parsed = parseIngredient(line)
  assert.equal(parsed.raw, line)
  assert.deepEqual(
    [parsed.quantity, parsed.unit, parsed.item, parsed.note],
    [3, 'clove', 'garlic', 'minced']
  )
})
