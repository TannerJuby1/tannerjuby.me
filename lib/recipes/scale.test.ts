import assert from 'node:assert/strict'
import test from 'node:test'

import type { RecipeLine } from '../notion/types.ts'
import { describeLine, formatQuantity, lineText } from './scale.ts'

const line = (overrides: Partial<RecipeLine>): RecipeLine => ({
  id: 'l',
  recipeId: 'r',
  ingredientId: 'i',
  group: '',
  order: 1,
  variant: '',
  note: '',
  scales: true,
  alternative: false,
  raw: '',
  ...overrides
})
const text = (l: RecipeLine, name: string, factor: number) =>
  lineText(describeLine(l, { name }, factor))

// Values below are worked out by hand from the recipe lines, not computed by
// the code under test.
test('butter: tbsp up-convert to cups when scaling, weight scales linearly', () => {
  const butter = line({ quantity: 8, unit: 'tbsp', grams: 113 })

  assert.equal(text(butter, 'Butter', 1), '8 tbsp (113 g) butter')
  assert.equal(text(butter, 'Butter', 1.5), '¾ cup (170 g) butter')
  assert.equal(text(butter, 'Butter', 2), '1 cup (226 g) butter')
  assert.equal(text(butter, 'Butter', 3), '1 ½ cups (339 g) butter')
})

test('1x never rewrites the unit the recipe was written in', () => {
  assert.equal(
    text(line({ quantity: 6, unit: 'tsp' }), 'Baking powder', 1),
    '6 tsp baking powder'
  )
  assert.equal(
    text(line({ quantity: 16, unit: 'tbsp' }), 'Butter', 1),
    '16 tbsp butter'
  )
})

test('teaspoons become tablespoons only when it is a clean number', () => {
  const tsp = line({ quantity: 2, unit: 'tsp' })

  assert.equal(text(tsp, 'Vanilla extract', 1.5), '1 tbsp vanilla extract')
  assert.equal(text(tsp, 'Vanilla extract', 3), '2 tbsp vanilla extract')
  assert.equal(
    text(line({ quantity: 1, unit: 'tsp' }), 'Salt', 2),
    '2 tsp salt'
  )
  // 6 tbsp x 1.5 = 9 tbsp = 9/16 cup, which is not a kitchen fraction
  assert.equal(
    text(line({ quantity: 6, unit: 'tbsp' }), 'Sugar', 1.5),
    '9 tbsp sugar'
  )
})

test('counts take the plural, and a size word stays with the item', () => {
  const egg = line({ quantity: 1, unit: 'large', grams: 50 })
  const jalapeno = line({ quantity: 1, grams: 14 })

  assert.equal(text(egg, 'Egg', 1), '1 large egg (50 g)')
  assert.equal(text(egg, 'Egg', 2), '2 large eggs (100 g)')
  assert.equal(text(jalapeno, 'Jalapeño', 3), '3 jalapeños (42 g)')
  assert.equal(text(line({ quantity: 2 }), 'Potato', 1), '2 potatoes')
  assert.equal(
    text(line({ quantity: 1, unit: 'cup' }), 'Blueberries', 3),
    '3 cups blueberries'
  )
})

test('ranges scale at both ends, in quantity and in grams', () => {
  const flour = line({
    quantity: 3,
    quantityMax: 3.5,
    unit: 'cup',
    grams: 360,
    gramsMax: 420
  })

  assert.equal(
    text(flour, 'Bread flour', 1),
    '3–3 ½ cups (360–420 g) bread flour'
  )
  assert.equal(
    text(flour, 'Bread flour', 2),
    '6–7 cups (720–840 g) bread flour'
  )
})

test('thirds and eighths are written as fractions', () => {
  const third = line({ quantity: 1 / 3, unit: 'cup' })

  assert.equal(text(third, 'Sugar', 1), '⅓ cup sugar')
  assert.equal(text(third, 'Sugar', 2), '⅔ cup sugar')
  assert.equal(text(third, 'Sugar', 3), '1 cup sugar')
  assert.equal(
    text(line({ quantity: 0.25, unit: 'tsp' }), 'Salt', 1.5),
    '⅜ tsp salt'
  )
})

test('to-taste lines do not scale and keep their note', () => {
  const salt = line({ scales: false, note: 'to taste' })
  const described = describeLine(salt, { name: 'Salt' }, 3)

  assert.equal(lineText(described), 'salt')
  assert.equal(described.note, 'to taste')
})

test('weight-scaled lines show their measure at 1x and grams otherwise', () => {
  const flour = line({ measure: '3/4 cup plus 1 tbsp', grams: 100 })

  assert.equal(text(flour, 'Flour', 1), '3/4 cup plus 1 tbsp (100 g) flour')
  assert.equal(text(flour, 'Flour', 2), '200 g flour')
  assert.equal(
    text(line({ measure: '1 tbsp plus 1 tsp', grams: 25 }), 'Honey', 1.5),
    '38 g honey'
  )
})

test('the variant reads before the ingredient; proper nouns keep their capital', () => {
  assert.equal(
    text(line({ quantity: 1, unit: 'tsp', variant: 'coarse' }), 'Salt', 1),
    '1 tsp coarse salt'
  )
  assert.equal(
    text(
      line({ quantity: 2, unit: 'tbsp', variant: 'dark' }),
      'Brown sugar',
      1
    ),
    '2 tbsp dark brown sugar'
  )
  assert.equal(
    text(line({ quantity: 1, unit: 'cup', grams: 245 }), 'Greek yogurt', 1),
    '1 cup (245 g) Greek yogurt'
  )
})

test('quantities that are not a kitchen fraction fall back to one decimal', () => {
  assert.equal(formatQuantity(2.5), '2 ½')
  assert.equal(formatQuantity(1.9999), '2')
  assert.equal(formatQuantity(0.9), '0.9')
  assert.equal(formatQuantity(0.125), '⅛')
  assert.equal(formatQuantity(4), '4')
})

test('4 tsp stays 4 tsp: thirds of a tablespoon are not a thing', () => {
  assert.equal(
    text(line({ quantity: 2, unit: 'tsp', grams: 8 }), 'Baking powder', 2),
    '4 tsp (16 g) baking powder'
  )
  // but half a tablespoon is: 3 tsp x 1.5 = 4.5 tsp = 1 1/2 tbsp
  assert.equal(
    text(line({ quantity: 3, unit: 'tsp' }), 'Salt', 1.5),
    '1 ½ tbsp salt'
  )
})

test('a value that is 1 after rounding stays singular', () => {
  const third = line({ quantity: 2 / 3, unit: 'cup' })

  assert.equal(text(third, 'Shortening', 1.5), '1 cup shortening')
})
