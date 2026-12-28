import assert from 'node:assert/strict'
import test from 'node:test'

import { parseRecipePage } from './recipe.ts'

const page = (properties: Record<string, unknown>, content: string) =>
  `<page url="https://app.notion.com/p/x">\n<properties>\n${JSON.stringify(properties)}\n</properties>\n<iconMetadata>null</iconMetadata>\n<content>\n${content}\n</content>\n</page>`

const props = {
  Name: 'Cowboy Beans',
  Overview: '',
  Tags: ['Dinner', 'Side'],
  url: 'https://app.notion.com/p/48f3988306d74433b9dcfeaae8fe1271'
}

test('single section: ingredients are removed from the body, instructions stay', () => {
  const recipe = parseRecipePage(
    page(
      props,
      '## Ingredients\n\n- 1/2 cup (136 grams) ketchup\n- Bacon, as much as desired\n\n## Instructions\n\n1. Mix\n2. Cook'
    )
  )

  assert.equal(recipe.legacyId, '48f3988306d74433b9dcfeaae8fe1271')
  assert.deepEqual(recipe.tags, ['Dinner', 'Side'])
  assert.deepEqual(
    recipe.ingredients.map((i) => [i.order, i.group, i.item, i.scales]),
    [
      [1, '', 'ketchup', true],
      [2, '', 'Bacon', false]
    ]
  )
  assert.equal(recipe.body, '## Instructions\n\n1. Mix\n2. Cook')
})

test('sub-headings under Ingredients become groups', () => {
  const recipe = parseRecipePage(
    page(
      props,
      '### Ingredients\n\n#### Wet Ingredients\n\n- 1 cup milk\n\n#### Dry Ingredients\n\n- 2 cups flour\n\n### Instructions\n\n1. Mix'
    )
  )

  assert.deepEqual(
    recipe.ingredients.map((i) => i.group),
    ['Wet Ingredients', 'Dry Ingredients']
  )
  assert.equal(recipe.body, '### Instructions\n\n1. Mix')
})

test('a page with several recipes keeps each section name as the group', () => {
  const recipe = parseRecipePage(
    page(
      props,
      '# Dough\n\n## Ingredients\n\n- 1 large egg\n\n## Instructions\n\n1. Knead\n\n# Carbonara\n\n## Ingredients\n\n- 200 g pasta\n\n## Instructions\n\n1. Cook'
    )
  )

  assert.deepEqual(
    recipe.ingredients.map((i) => [i.group, i.item]),
    [
      ['Dough', 'egg'],
      ['Carbonara', 'pasta']
    ]
  )
  assert.match(recipe.body, /# Dough[\s\S]*# Carbonara/)
  assert.doesNotMatch(recipe.body, /Ingredients/)
})

test('prose sections without an Ingredients heading are untouched', () => {
  const recipe = parseRecipePage(
    page(
      props,
      '# Maintaining Starter\n\nFeed it daily.\n\n# Baking a Loaf\n\n## Ingredients\n\n- 2 tsp flaky salt\n\n## Instructions\n\n1. Bake'
    )
  )

  assert.equal(recipe.ingredients[0]!.group, '')
  assert.match(recipe.body, /Maintaining Starter\n\nFeed it daily\./)
})

test('an Inspiration bookmark becomes the Source URL', () => {
  const recipe = parseRecipePage(
    page(
      props,
      '<i>Inspiration:</i>\n\n<bookmark source="https://example.com/r" />\n\n## Ingredients\n\n- 1 cup milk'
    )
  )

  assert.equal(recipe.sourceUrl, 'https://example.com/r')
  assert.equal(recipe.body, '')
})

test('unexpected content in an Ingredients section is kept and reported', () => {
  const recipe = parseRecipePage(
    page(props, '## Ingredients\n\n- 1 cup milk\n\nStir gently.')
  )

  assert.match(recipe.body, /Stir gently\./)
  assert.ok(recipe.review.some((r) => /unexpected content/.test(r)))
})
