import assert from 'node:assert/strict'
import test from 'node:test'

import { coverInitial, coverTone, topicEmoji } from './covers.ts'

test('the first tag in the priority order wins, not the first tag listed', () => {
  assert.equal(topicEmoji(['Dinner', 'Sourdough'], 'Anything'), '🍞')
  // Dessert outranks Baking, Beef outranks Side
  assert.equal(topicEmoji(['Baking', 'Dessert'], 'Cake'), '🍰')
  assert.equal(topicEmoji(['Side', 'Beef'], 'Roll'), '🥩')
})

test('for every pair of topics the higher one in the written order wins, whichever tag is listed first', () => {
  // the priority order from the step 13 plan, highest first
  const order: Array<[string, string]> = [
    ['Sourdough', '🍞'],
    ['Dessert', '🍰'],
    ['Soup', '🍲'],
    ['Fish', '🐟'],
    ['Beef', '🥩'],
    ['Chicken', '🍗'],
    ['Pasta', '🍝'],
    ['Pork', '🥓'],
    ['Breakfast', '🥞'],
    ['Smoker', '🔥'],
    ['Crock Pot', '🍲'],
    ['Side', '🥗'],
    ['Salad', '🥗'],
    ['Baking', '🧁']
  ]

  for (const [i, [high, emoji]] of order.entries()) {
    for (const [low] of order.slice(i + 1)) {
      assert.equal(
        topicEmoji([low, high], 'Untitled'),
        emoji,
        `${high} over ${low}`
      )
      assert.equal(
        topicEmoji([high, low], 'Untitled'),
        emoji,
        `${high} over ${low}`
      )
    }
  }
})

test('every topic has its emoji', () => {
  const table: Array<[string, string]> = [
    ['Sourdough', '🍞'],
    ['Dessert', '🍰'],
    ['Soup', '🍲'],
    ['Fish', '🐟'],
    ['Beef', '🥩'],
    ['Chicken', '🍗'],
    ['Pasta', '🍝'],
    ['Pork', '🥓'],
    ['Breakfast', '🥞'],
    ['Smoker', '🔥'],
    ['Crock Pot', '🍲'],
    ['Side', '🥗'],
    ['Salad', '🥗'],
    ['Baking', '🧁']
  ]

  for (const [tag, emoji] of table) {
    assert.equal(topicEmoji([tag], 'Untitled'), emoji, tag)
  }
})

test('tags match without caring about case, and only whole tags count', () => {
  assert.equal(topicEmoji(['crock pot'], 'Stew'), '🍲')
  assert.equal(topicEmoji(['Beefy'], 'Stew'), '🍽️')
})

test('with no matching tag the title is searched for the same words', () => {
  assert.equal(topicEmoji(['Dinner'], 'Creamy Chicken Pasta'), '🍗')
  assert.equal(topicEmoji([], 'Weeknight soup'), '🍲')
  // a word inside another word is not a match
  assert.equal(topicEmoji([], 'Besides'), '🍽️')
})

test('no tag and no keyword gives the plate', () => {
  assert.equal(topicEmoji([], 'Mystery Dish'), '🍽️')
  assert.equal(topicEmoji(['Dinner', 'Italian'], 'Mystery Dish'), '🍽️')
})

test('the tile colour is one of four and stable per slug', () => {
  assert.equal(coverTone('sourdough-bread'), 0)
  assert.equal(coverTone('atomic-components'), 1)
  assert.equal(coverTone('sourdough-bread'), coverTone('sourdough-bread'))

  const tones = new Set(
    Array.from({ length: 40 }, (_, index) => coverTone(`slug-${index}`))
  )

  assert.deepEqual(
    [...tones].toSorted((a, b) => a - b),
    [0, 1, 2, 3]
  )
})

test('the initial is the first letter or digit of the title, upper-cased', () => {
  assert.equal(coverInitial('atomic components'), 'A')
  assert.equal(coverInitial('  “Quoted” title'), 'Q')
  assert.equal(coverInitial('2021 Portal'), '2')
  assert.equal(coverInitial('Élan'), 'É')
  assert.equal(coverInitial(''), '•')
  assert.equal(coverInitial('…'), '•')
})
