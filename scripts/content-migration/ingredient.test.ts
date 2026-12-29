import assert from 'node:assert/strict'
import test from 'node:test'

import {
  expandIngredientLine,
  parseIngredient,
  parseIngredientLine
} from './ingredient.ts'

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

test('"plus" lines with grams scale by weight and keep the measure for 1x', () => {
  assert.deepEqual(pick('About 3/4 cup plus 1 tbsp (100 grams) flour'), {
    item: 'flour',
    grams: 100,
    measure: '3/4 cup plus 1 tbsp',
    scales: true
  })
  assert.deepEqual(pick('1 tbsp plus 1 tsp (25 grams) honey'), {
    item: 'honey',
    grams: 25,
    measure: '1 tbsp plus 1 tsp',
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

const rows = (line: string) =>
  expandIngredientLine(line).map((r) => [
    r.item,
    r.quantity,
    r.unit,
    r.alternative ?? false,
    r.scales
  ])

test('adjective lists join the noun: boneless, skinless chicken', () => {
  assert.deepEqual(
    pick('2 lb (907 grams) boneless, skinless chicken breasts'),
    {
      item: 'boneless skinless chicken breasts',
      quantity: 2,
      unit: 'lb',
      grams: 907,
      scales: true
    }
  )
})

test('canned goods: size and prep become notes, the product is the item', () => {
  const tomatoes = parseIngredient(
    '1 can, 14.5 oz (411 grams), diced tomatoes, undrained'
  )
  assert.equal(tomatoes.item, 'diced tomatoes')
  assert.equal(tomatoes.unit, 'can')
  assert.equal(tomatoes.grams, 411)
  assert.match(tomatoes.note ?? '', /14\.5 oz/)
  assert.match(tomatoes.note ?? '', /undrained/)

  const beans = parseIngredient(
    '2 cans, 14.5 oz each (822 grams total before draining), cut green beans, drained'
  )
  assert.equal(beans.item, 'cut green beans')
  assert.equal(beans.quantity, 2)
})

test('fluid ounces, ears, handfuls, sheets and jars are units', () => {
  assert.deepEqual(
    pick('12 fl oz (approx. 355 grams) dark ale or stout').unit,
    'fl oz'
  )
  assert.deepEqual(
    pick('1 ear fresh corn (approx. 90 grams kernels), optional').unit,
    'ear'
  )
  assert.equal(pick('2 handfuls spinach (approx. 60 grams)').unit, 'handful')
  assert.equal(
    pick(
      '8 sheets whole-wheat phyllo dough (weight varies by brand and sheet size)'
    ).unit,
    'sheet'
  )
  assert.equal(
    pick(
      '2 jars, 4.5 oz each (255 grams total before draining), sliced mushrooms, drained'
    ).item,
    'sliced mushrooms'
  )
})

test('"2 cups / 8 oz" is an equivalent measure, not part of the name', () => {
  const result = pick('2 cups / 8 oz (227 grams) shredded cheddar')
  assert.equal(result.item, 'shredded cheddar')
  assert.equal(result.note, 'also 8 oz')
})

test('salt and pepper become two to-taste rows', () => {
  assert.deepEqual(rows('Kosher salt and black pepper, to taste'), [
    ['Kosher salt', undefined, undefined, false, false],
    ['black pepper', undefined, undefined, false, false]
  ])
})

test('"1 large egg plus 1 yolk" becomes an egg and an egg yolk', () => {
  assert.deepEqual(
    rows('1 large egg plus 1 yolk (approx. 67 grams without shell)'),
    [
      ['egg', 1, 'large', false, true],
      ['egg yolk', 1, undefined, false, true]
    ]
  )
})

test('lowercase "or" between two items makes the second an alternative with the same amount', () => {
  const rows2 = expandIngredientLine(
    '1/4 cup (60 grams) sour cream or Greek yogurt'
  )
  assert.deepEqual(
    rows2.map((r) => [r.item, r.quantity, r.alternative ?? false]),
    [
      ['sour cream', 0.25, false],
      ['Greek yogurt', 0.25, true]
    ]
  )
  assert.equal(rows2[1]!.grams, undefined)
  assert.deepEqual(
    expandIngredientLine('2 tbsp pecan halves or pieces').map((r) => r.item),
    ['pecan halves', 'pecan pieces']
  )
  assert.deepEqual(
    expandIngredientLine('1 tsp instant or active dry yeast').map(
      (r) => r.item
    ),
    ['instant yeast', 'active dry yeast']
  )
})

test('hand-written overrides replace lines no rule can untangle', () => {
  const line = 'Ranch or blue cheese dressing, for serving'
  assert.deepEqual(
    expandIngredientLine(line).map((r) => [r.item, r.alternative ?? false]),
    [
      ['ranch dressing', false],
      ['blue cheese dressing', true]
    ]
  )
  assert.equal(expandIngredientLine(line)[0]!.raw, line)
})

test('"broth or bouillon" is one broth line: bouillon with water is implied', () => {
  const lines = expandIngredientLine(
    '4 cups (960 grams) beef broth or prepared beef bouillon'
  )

  assert.equal(lines.length, 1)
  assert.deepEqual(
    [lines[0]!.item, lines[0]!.quantity, lines[0]!.unit, lines[0]!.grams],
    ['beef broth', 4, 'cup', 960]
  )
  assert.match(lines[0]!.note ?? '', /bouillon made with water/)
})

test('an alternative to a weight-scaled line keeps the grams so it can still scale', () => {
  const [first, second] = expandIngredientLine(
    '6 tbsp plus 2 tsp (100 grams) coffee or espresso'
  )

  assert.deepEqual(
    [first!.item, first!.grams, first!.measure],
    ['coffee', 100, '6 tbsp plus 2 tsp']
  )
  assert.deepEqual(
    [second!.item, second!.grams, second!.measure, second!.alternative],
    ['espresso', 100, '6 tbsp plus 2 tsp', true]
  )
})
