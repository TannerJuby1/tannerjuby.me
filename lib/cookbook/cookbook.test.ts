import assert from 'node:assert/strict'
import test from 'node:test'

import {
  buildSearchText,
  filterRecipes,
  readFilters,
  cardChips,
  orderedTypes,
  recipeTypes,
  tagCounts,
  typeCounts,
  writeFilters,
  type CookbookFilters
} from './cookbook.ts'

const recipe = (
  slug: string,
  overrides: Partial<{
    title: string
    overview: string
    tags: string[]
    types: string[]
    searchText: string
  }> = {}
) => ({
  slug,
  title: slug,
  overview: '',
  tags: [] as string[],
  types: [] as string[],
  searchText: '',
  ...overrides
})

const none: CookbookFilters = { q: '', types: [], tags: [] }

// Shaped like the real Recipes rows, newest first.
const recipes = [
  recipe('jalapeno-popper-meatballs', {
    title: 'Jalapeño Popper Meatballs',
    tags: ['Beef'],
    types: ['Dinner'],
    searchText: buildSearchText(
      {
        title: 'Jalapeño Popper Meatballs',
        overview: '',
        tags: ['Beef'],
        types: ['Dinner']
      },
      ['Ground beef', 'Cream cheese', 'Scallion', 'Green onion']
    )
  }),
  recipe('sourdough-bread', {
    title: 'Sourdough Bread',
    overview: 'Crusty and tangy.',
    tags: ['Baking', 'Sourdough'],
    types: ['Bread'],
    searchText: buildSearchText(
      {
        title: 'Sourdough Bread',
        overview: 'Crusty and tangy.',
        tags: ['Baking', 'Sourdough'],
        types: ['Bread']
      },
      ['Bread flour', 'Salt']
    )
  }),
  recipe('chicken-pasta', {
    title: 'Chicken Pasta',
    tags: ['Chicken', 'Italian'],
    types: ['Dinner'],
    searchText: buildSearchText(
      {
        title: 'Chicken Pasta',
        overview: '',
        tags: ['Chicken', 'Italian'],
        types: ['Dinner']
      },
      ['Penne', 'Heavy cream']
    )
  })
]

const slugs = (items: { slug: string }[]) => items.map((i) => i.slug)

test('empty filters return everything in the original order', () => {
  assert.deepEqual(slugs(filterRecipes(recipes, none)), [
    'jalapeno-popper-meatballs',
    'sourdough-bread',
    'chicken-pasta'
  ])
  assert.deepEqual(
    slugs(filterRecipes(recipes, { q: '   ', types: [], tags: [] })),
    ['jalapeno-popper-meatballs', 'sourdough-bread', 'chicken-pasta']
  )
})

test('buildSearchText holds the title, overview, tags and ingredient names', () => {
  const text = buildSearchText(
    {
      title: 'Toast',
      overview: 'Quick.',
      tags: ['Sourdough'],
      types: ['Breakfast']
    },
    ['Bread', 'Butter']
  )

  for (const word of [
    'Toast',
    'Quick.',
    'Sourdough',
    'Breakfast',
    'Bread',
    'Butter'
  ]) {
    assert.ok(text.includes(word), word)
  }
})

test('case and diacritics are ignored in both directions', () => {
  assert.deepEqual(
    slugs(filterRecipes(recipes, { q: 'jalapeno', types: [], tags: [] })),
    ['jalapeno-popper-meatballs']
  )
  assert.deepEqual(
    slugs(filterRecipes(recipes, { q: 'JALAPEÑO', types: [], tags: [] })),
    ['jalapeno-popper-meatballs']
  )
  assert.deepEqual(
    slugs(filterRecipes(recipes, { q: 'sOURdough', types: [], tags: [] })),
    ['sourdough-bread']
  )
})

test('a word found only in an ingredient name finds its recipe', () => {
  assert.deepEqual(
    slugs(filterRecipes(recipes, { q: 'heavy cream', types: [], tags: [] })),
    ['chicken-pasta']
  )
  assert.deepEqual(
    slugs(filterRecipes(recipes, { q: 'scallion', types: [], tags: [] })),
    ['jalapeno-popper-meatballs']
  )
})

test('an alias passed with the names finds the recipe too', () => {
  // the server passes names and aliases together; "green onion" is an alias of Scallion
  assert.deepEqual(
    slugs(filterRecipes(recipes, { q: 'green onion', types: [], tags: [] })),
    ['jalapeno-popper-meatballs']
  )
})

test('every word of a multi-word query must match, in any order', () => {
  assert.deepEqual(
    slugs(filterRecipes(recipes, { q: 'pasta penne', types: [], tags: [] })),
    ['chicken-pasta']
  )
  assert.deepEqual(
    slugs(filterRecipes(recipes, { q: 'pasta bread', types: [], tags: [] })),
    []
  )
})

test('two selected tags narrow the list; one tag keeps the rest', () => {
  assert.deepEqual(slugs(filterRecipes(recipes, { ...none, tags: ['Beef'] })), [
    'jalapeno-popper-meatballs'
  ])
  assert.deepEqual(
    slugs(filterRecipes(recipes, { ...none, tags: ['Chicken', 'Italian'] })),
    ['chicken-pasta']
  )
  assert.deepEqual(
    slugs(filterRecipes(recipes, { ...none, tags: ['Beef', 'Italian'] })),
    []
  )
})

test('types match any-of, tags all-of, and both combine with search', () => {
  assert.deepEqual(
    slugs(filterRecipes(recipes, { ...none, types: ['Dinner'] })),
    ['jalapeno-popper-meatballs', 'chicken-pasta']
  )
  assert.deepEqual(
    slugs(filterRecipes(recipes, { ...none, types: ['Dinner', 'Bread'] })),
    ['jalapeno-popper-meatballs', 'sourdough-bread', 'chicken-pasta']
  )
  assert.deepEqual(
    slugs(
      filterRecipes(recipes, { ...none, types: ['Dinner'], tags: ['Chicken'] })
    ),
    ['chicken-pasta']
  )
  assert.deepEqual(
    slugs(filterRecipes(recipes, { q: 'cream', types: ['Dinner'], tags: [] })),
    ['jalapeno-popper-meatballs', 'chicken-pasta']
  )
  assert.deepEqual(
    slugs(filterRecipes(recipes, { q: 'cream', types: ['Bread'], tags: [] })),
    []
  )
})

test('the search text holds the types, so typing a type finds its recipes', () => {
  assert.ok(
    buildSearchText(
      { title: 'T', overview: '', tags: [], types: ['Dessert'] },
      []
    ).includes('Dessert')
  )
  assert.deepEqual(slugs(filterRecipes(recipes, { ...none, q: 'bread' })), [
    'sourdough-bread'
  ])
  assert.deepEqual(slugs(filterRecipes(recipes, { ...none, q: 'dinner' })), [
    'jalapeno-popper-meatballs',
    'chicken-pasta'
  ])
})

test('tagCounts lists the most used first, then by name', () => {
  assert.deepEqual(tagCounts(recipes), [
    { tag: 'Baking', count: 1 },
    { tag: 'Beef', count: 1 },
    { tag: 'Chicken', count: 1 },
    { tag: 'Italian', count: 1 },
    { tag: 'Sourdough', count: 1 }
  ])
  assert.deepEqual(tagCounts([]), [])
})

test('the fixed type order is the chip order', () => {
  assert.deepEqual(recipeTypes, [
    'Breakfast',
    'Lunch',
    'Dinner',
    'Side',
    'Appetizer',
    'Soup',
    'Dessert',
    'Bread',
    'Snack',
    'Drink'
  ])
})

test('typeCounts keeps the fixed order, only types in use, with their counts', () => {
  assert.deepEqual(typeCounts(recipes), [
    { type: 'Dinner', count: 2 },
    { type: 'Bread', count: 1 }
  ])
  assert.deepEqual(typeCounts([]), [])
})

test('types outside the fixed list come after it, sorted', () => {
  const items = [
    { ...recipe('a'), types: ['Zeta', 'Dinner'] },
    { ...recipe('b'), types: ['Alpha'] }
  ]

  assert.deepEqual(
    typeCounts(items).map(({ type }) => type),
    ['Dinner', 'Alpha', 'Zeta']
  )
  assert.deepEqual(orderedTypes(['Zeta', 'Side', 'Alpha', 'Breakfast']), [
    'Breakfast',
    'Side',
    'Alpha',
    'Zeta'
  ])
})

const params = (search: string) => new URLSearchParams(search)
const known = { types: ['Dinner', 'Bread'], tags: ['Beef', 'Italian'] }

test('readFilters reads q, repeated type and repeated tag', () => {
  assert.deepEqual(
    readFilters(params('q=pasta&type=Dinner&tag=Beef&tag=Italian'), known),
    { q: 'pasta', types: ['Dinner'], tags: ['Beef', 'Italian'] }
  )
  assert.deepEqual(readFilters(params(''), known), {
    q: '',
    types: [],
    tags: []
  })
})

test('readFilters drops unknown, repeated and wrongly-cased values, and does not mix types with tags', () => {
  assert.deepEqual(
    readFilters(
      params('type=Nope&type=Dinner&type=Dinner&type=dinner&tag=Dinner'),
      known
    ),
    { q: '', types: ['Dinner'], tags: [] }
  )
})

test('readFilters caps q at 100 characters and each list at 8', () => {
  assert.equal(
    readFilters(params(`q=${'a'.repeat(300)}`), known).q,
    'a'.repeat(100)
  )

  const many = Array.from({ length: 12 }, (_, i) => `T${i}`)
  const url = many.map((t) => `tag=${t}&type=${t}`).join('&')
  const read = readFilters(params(url), { types: many, tags: many })

  assert.deepEqual(read.tags, many.slice(0, 8))
  assert.deepEqual(read.types, many.slice(0, 8))
})

test('readFilters decodes malformed percent-encoding to fixed values and drops what is not known', () => {
  // %E0%A4 is a truncated UTF-8 sequence, read as one U+FFFD; "%A" is not
  // an escape, so it stays as written. %25 is a literal "%", not a tag.
  assert.deepEqual(
    readFilters(
      params('q=%E0%A4%A&tag=%25&tag=Beef&type=zz&type=Dinner'),
      known
    ),
    { q: '\uFFFD%A', types: ['Dinner'], tags: ['Beef'] }
  )
  assert.deepEqual(readFilters(params('q=%&tag=%&type=%'), known), {
    q: '%',
    types: [],
    tags: []
  })
})

test('writeFilters gives the query string, empty when nothing is set', () => {
  assert.equal(
    writeFilters({ q: 'pasta', types: ['Dinner'], tags: ['Beef', 'Italian'] }),
    'q=pasta&type=Dinner&tag=Beef&tag=Italian'
  )
  assert.equal(writeFilters({ q: '   ', types: [], tags: [] }), '')
  assert.equal(writeFilters(none), '')
  assert.equal(
    writeFilters({ q: 'mac & cheese', types: ['Side'], tags: ['Crock Pot'] }),
    'q=mac+%26+cheese&type=Side&tag=Crock+Pot'
  )
})

test('write then read gives back the same filters', () => {
  const filters = {
    q: 'mac & cheese',
    types: ['Dinner'],
    tags: ['Beef', 'Italian']
  }

  assert.deepEqual(readFilters(params(writeFilters(filters)), known), filters)
})

test('cards show types first (cyan), then tags (green), at most three chips in all', () => {
  assert.deepEqual(cardChips(['Dinner'], ['Beef', 'Pasta', 'Italian'], 3), [
    { label: 'Dinner', kind: 'type' },
    { label: 'Beef', kind: 'tag' },
    { label: 'Pasta', kind: 'tag' }
  ])
  assert.deepEqual(
    cardChips(['Dinner', 'Side', 'Soup', 'Snack'], ['Beef'], 3),
    [
      { label: 'Dinner', kind: 'type' },
      { label: 'Side', kind: 'type' },
      { label: 'Soup', kind: 'type' }
    ]
  )
  assert.deepEqual(cardChips([], [], 3), [])
})

test('a type the CMS adds after the fixed list shows up after the fixed ones, sorted', () => {
  // the mapper keeps every Type option (see properties.test.ts); the order is decided here
  assert.deepEqual(
    typeCounts([
      { types: ['Brunch', 'Dinner'] },
      { types: ['Aperitif', 'Breakfast'] },
      { types: ['Brunch'] }
    ]),
    [
      { type: 'Breakfast', count: 1 },
      { type: 'Dinner', count: 1 },
      { type: 'Aperitif', count: 1 },
      { type: 'Brunch', count: 2 }
    ]
  )
})
