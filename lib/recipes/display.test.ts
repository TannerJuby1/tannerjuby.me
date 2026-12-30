import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  describeSection,
  formatMinutes,
  renderLine,
  scaledServings,
  toScalableSections,
  type ScalableLine
} from './display.ts'

const base: ScalableLine = {
  name: 'Butter',
  variant: '',
  note: '',
  scales: true,
  alternative: false
}

const butter: ScalableLine = {
  ...base,
  quantity: 8,
  unit: 'tbsp',
  grams: 226
}
const eggs: ScalableLine = { ...base, name: 'Egg', quantity: 2, unit: 'large' }
const salt: ScalableLine = {
  ...base,
  name: 'Salt',
  variant: 'coarse',
  note: 'to taste',
  scales: false
}
const onion: ScalableLine = {
  ...base,
  name: 'Onion',
  quantity: 1,
  note: 'thinly sliced'
}
const flour: ScalableLine = { ...base, name: 'Flour', grams: 200 }
const oil: ScalableLine = {
  ...base,
  name: 'Olive oil',
  quantity: 2,
  unit: 'tbsp',
  alternative: true
}

test('1x reads the line as written, with the weight in parentheses', () => {
  const line = renderLine(butter, 1)

  assert.equal(line.text, '8 tbsp (226 g) butter')
  assert.equal(line.lead, '8 tbsp')
  assert.equal(line.rest, '(226 g) butter')
})

test('2x doubles the quantity and weight and up-converts 16 tbsp to a cup', () => {
  assert.equal(renderLine(butter, 2).text, '1 cup (452 g) butter')
})

test('sizes read as part of the item, which pluralizes', () => {
  assert.equal(renderLine(eggs, 1).text, '2 large eggs')
  assert.equal(renderLine(eggs, 3).text, '6 large eggs')
  assert.equal(renderLine(eggs, 3).lead, '6 large')
  assert.equal(renderLine(eggs, 3).rest, 'eggs')
})

test('the note follows the name after a comma', () => {
  assert.equal(renderLine(onion, 1).text, '1 onion, thinly sliced')
  assert.equal(renderLine(onion, 2).text, '2 onions, thinly sliced')
  assert.equal(renderLine(onion, 2).rest, 'onions, thinly sliced')
})

test('a note with ; separators from the migration reads with commas, trimmed', () => {
  const noted = (note: string) => renderLine({ ...onion, note }, 1).text

  assert.equal(
    noted('before draining; 4 oz; drained'),
    '1 onion, before draining, 4 oz, drained'
  )
  assert.equal(
    noted('; about 2 medium; shredded'),
    '1 onion, about 2 medium, shredded'
  )
  assert.equal(
    noted('peeled; mashed; very; ripe'),
    '1 onion, peeled, mashed, very, ripe'
  )
  assert.equal(noted('chopped;'), '1 onion, chopped')
  assert.equal(noted('thinly sliced'), '1 onion, thinly sliced')
  assert.equal(noted(''), '1 onion')
  assert.equal(noted(' ; '), '1 onion')
})

test('lines that do not scale are unchanged at every factor and are not accented', () => {
  for (const factor of [1, 1.5, 2, 3]) {
    const line = renderLine(salt, factor)

    assert.equal(line.text, 'coarse salt, to taste')
    assert.equal(line.lead, '')
    assert.equal(line.scaled, false)
  }
})

test('a weight-only line scales by weight', () => {
  assert.equal(renderLine(flour, 1).text, '200 g flour')
  assert.equal(renderLine(flour, 1.5).text, '300 g flour')
  assert.equal(renderLine(flour, 1.5).lead, '300 g')
})

test('an alternative is marked so the UI can prefix "or"', () => {
  assert.equal(renderLine(oil, 1).alternative, true)
  assert.equal(renderLine(butter, 1).alternative, false)
  assert.equal(renderLine(oil, 1).text, '2 tbsp olive oil')
})

test('scaled lines are marked scaled', () => {
  assert.equal(renderLine(butter, 2).scaled, true)
})

test('a section keeps its group name and the order of its lines', () => {
  const section = describeSection(
    { group: 'Wet Ingredients', lines: [eggs, salt, butter] },
    2
  )

  assert.equal(section.group, 'Wet Ingredients')
  assert.deepEqual(
    section.lines.map((line) => line.text),
    ['4 large eggs', 'coarse salt, to taste', '1 cup (452 g) butter']
  )
})

test('the browser copy of a section carries the scaling fields and no ids', () => {
  const sections = toScalableSections([
    {
      group: 'Dry',
      lines: [
        {
          line: {
            id: 'line-id-1',
            recipeId: 'recipe-id-1',
            ingredientId: 'ingredient-id-1',
            group: 'Dry',
            order: 1,
            quantity: 2,
            unit: 'cup',
            grams: 240,
            variant: 'whole wheat',
            note: 'sifted',
            scales: true,
            alternative: false,
            raw: '2 cups whole wheat flour'
          },
          ingredient: {
            id: 'ingredient-id-1',
            name: 'Flour',
            category: 'Baking',
            aliases: ['AP flour'],
            parentId: 'parent-id'
          }
        }
      ]
    }
  ])

  assert.deepEqual(sections, [
    {
      group: 'Dry',
      lines: [
        {
          name: 'Flour',
          quantity: 2,
          quantityMax: undefined,
          unit: 'cup',
          grams: 240,
          gramsMax: undefined,
          measure: undefined,
          variant: 'whole wheat',
          note: 'sifted',
          scales: true,
          alternative: false
        }
      ]
    }
  ])
  assert.doesNotMatch(JSON.stringify(sections), /id|raw|AP flour|Baking/)
})

test('servings scale with the factor and read as kitchen fractions', () => {
  assert.equal(scaledServings(4, 1), '4')
  assert.equal(scaledServings(4, 1.5), '6')
  assert.equal(scaledServings(3, 1.5), '4 ½')
  assert.equal(scaledServings(6, 3), '18')
})

test('minutes read as minutes under an hour and hours and minutes above', () => {
  assert.equal(formatMinutes(45), '45 min')
  assert.equal(formatMinutes(60), '1 h')
  assert.equal(formatMinutes(90), '1 h 30 min')
  assert.equal(formatMinutes(125), '2 h 5 min')
})
