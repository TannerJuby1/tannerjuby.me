import assert from 'node:assert/strict'
import test from 'node:test'

import {
  buildSearchText,
  filterRecipes,
  readFilters,
  tagCounts,
  writeFilters,
  type CookbookFilters
} from './cookbook.ts'

const recipe = (
  slug: string,
  overrides: Partial<{
    title: string
    overview: string
    tags: string[]
    searchText: string
  }> = {}
) => ({
  slug,
  title: slug,
  overview: '',
  tags: [] as string[],
  searchText: '',
  ...overrides
})

const none: CookbookFilters = { q: '', tags: [] }

// Shaped like the real Recipes rows, newest first.
const recipes = [
  recipe('jalapeno-popper-meatballs', {
    title: 'Jalapeño Popper Meatballs',
    tags: ['Dinner', 'Beef'],
    searchText: buildSearchText(
      {
        title: 'Jalapeño Popper Meatballs',
        overview: '',
        tags: ['Dinner', 'Beef']
      },
      ['Ground beef', 'Cream cheese', 'Scallion', 'Green onion']
    )
  }),
  recipe('sourdough-bread', {
    title: 'Sourdough Bread',
    overview: 'Crusty and tangy.',
    tags: ['Baking', 'Sourdough'],
    searchText: buildSearchText(
      {
        title: 'Sourdough Bread',
        overview: 'Crusty and tangy.',
        tags: ['Baking', 'Sourdough']
      },
      ['Bread flour', 'Salt']
    )
  }),
  recipe('chicken-pasta', {
    title: 'Chicken Pasta',
    tags: ['Dinner', 'Chicken', 'Italian'],
    searchText: buildSearchText(
      {
        title: 'Chicken Pasta',
        overview: '',
        tags: ['Dinner', 'Chicken', 'Italian']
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
  assert.deepEqual(slugs(filterRecipes(recipes, { q: '   ', tags: [] })), [
    'jalapeno-popper-meatballs',
    'sourdough-bread',
    'chicken-pasta'
  ])
})

test('buildSearchText holds the title, overview, tags and ingredient names', () => {
  const text = buildSearchText(
    { title: 'Toast', overview: 'Quick.', tags: ['Breakfast'] },
    ['Bread', 'Butter']
  )

  for (const word of ['Toast', 'Quick.', 'Breakfast', 'Bread', 'Butter']) {
    assert.ok(text.includes(word), word)
  }
})

test('case and diacritics are ignored in both directions', () => {
  assert.deepEqual(slugs(filterRecipes(recipes, { q: 'jalapeno', tags: [] })), [
    'jalapeno-popper-meatballs'
  ])
  assert.deepEqual(slugs(filterRecipes(recipes, { q: 'JALAPEÑO', tags: [] })), [
    'jalapeno-popper-meatballs'
  ])
  assert.deepEqual(
    slugs(filterRecipes(recipes, { q: 'sOURdough', tags: [] })),
    ['sourdough-bread']
  )
})

test('a word found only in an ingredient name finds its recipe', () => {
  assert.deepEqual(
    slugs(filterRecipes(recipes, { q: 'heavy cream', tags: [] })),
    ['chicken-pasta']
  )
  assert.deepEqual(slugs(filterRecipes(recipes, { q: 'scallion', tags: [] })), [
    'jalapeno-popper-meatballs'
  ])
})

test('an alias passed with the names finds the recipe too', () => {
  // the server passes names and aliases together; "green onion" is an alias of Scallion
  assert.deepEqual(
    slugs(filterRecipes(recipes, { q: 'green onion', tags: [] })),
    ['jalapeno-popper-meatballs']
  )
})

test('every word of a multi-word query must match, in any order', () => {
  assert.deepEqual(
    slugs(filterRecipes(recipes, { q: 'pasta penne', tags: [] })),
    ['chicken-pasta']
  )
  assert.deepEqual(
    slugs(filterRecipes(recipes, { q: 'pasta bread', tags: [] })),
    []
  )
})

test('two selected tags narrow the list; one tag keeps the rest', () => {
  assert.deepEqual(slugs(filterRecipes(recipes, { q: '', tags: ['Dinner'] })), [
    'jalapeno-popper-meatballs',
    'chicken-pasta'
  ])
  assert.deepEqual(
    slugs(filterRecipes(recipes, { q: '', tags: ['Dinner', 'Beef'] })),
    ['jalapeno-popper-meatballs']
  )
  assert.deepEqual(
    slugs(filterRecipes(recipes, { q: '', tags: ['Beef', 'Italian'] })),
    []
  )
})

test('search and tags combine', () => {
  assert.deepEqual(
    slugs(filterRecipes(recipes, { q: 'cream', tags: ['Dinner'] })),
    ['jalapeno-popper-meatballs', 'chicken-pasta']
  )
  assert.deepEqual(
    slugs(filterRecipes(recipes, { q: 'cream', tags: ['Beef'] })),
    ['jalapeno-popper-meatballs']
  )
})

test('tagCounts lists the most used first, then by name', () => {
  assert.deepEqual(tagCounts(recipes), [
    { tag: 'Dinner', count: 2 },
    { tag: 'Baking', count: 1 },
    { tag: 'Beef', count: 1 },
    { tag: 'Chicken', count: 1 },
    { tag: 'Italian', count: 1 },
    { tag: 'Sourdough', count: 1 }
  ])
  assert.deepEqual(tagCounts([]), [])
})

const params = (search: string) => new URLSearchParams(search)
const known = ['Dinner', 'Beef', 'Italian']

test('readFilters reads q and repeated tag', () => {
  assert.deepEqual(
    readFilters(params('q=pasta&tag=Dinner&tag=Italian'), known),
    {
      q: 'pasta',
      tags: ['Dinner', 'Italian']
    }
  )
  assert.deepEqual(readFilters(params(''), known), { q: '', tags: [] })
})

test('readFilters drops unknown and repeated tags', () => {
  assert.deepEqual(
    readFilters(params('tag=Nope&tag=Dinner&tag=Dinner&tag=dinner'), known)
      .tags,
    ['Dinner']
  )
})

test('readFilters caps q at 100 characters and tags at 8', () => {
  assert.equal(
    readFilters(params(`q=${'a'.repeat(300)}`), known).q,
    'a'.repeat(100)
  )

  const many = Array.from({ length: 12 }, (_, i) => `T${i}`)
  const url = many.map((t) => `tag=${t}`).join('&')

  assert.deepEqual(readFilters(params(url), many).tags, many.slice(0, 8))
})

test('readFilters decodes malformed percent-encoding to fixed values and drops what is not a known tag', () => {
  // %E0%A4 is a truncated UTF-8 sequence, read as one U+FFFD; "%A" is not
  // an escape, so it stays as written. %25 is a literal "%", not a tag.
  assert.deepEqual(
    readFilters(params('q=%E0%A4%A&tag=%25&tag=Dinner&tag=zz'), [
      'Dinner',
      'Beef'
    ]),
    { q: '\uFFFD%A', tags: ['Dinner'] }
  )
  // a lone "%" is kept literally
  assert.deepEqual(readFilters(params('q=%&tag=%'), known), {
    q: '%',
    tags: []
  })
})

test('writeFilters gives the query string, empty when nothing is set', () => {
  assert.equal(
    writeFilters({ q: 'pasta', tags: ['Dinner', 'Italian'] }),
    'q=pasta&tag=Dinner&tag=Italian'
  )
  assert.equal(writeFilters({ q: '   ', tags: [] }), '')
  assert.equal(writeFilters(none), '')
  assert.equal(
    writeFilters({ q: 'mac & cheese', tags: ['Crock Pot'] }),
    'q=mac+%26+cheese&tag=Crock+Pot'
  )
})

test('write then read gives back the same filters', () => {
  const filters = { q: 'mac & cheese', tags: ['Dinner', 'Beef'] }

  assert.deepEqual(readFilters(params(writeFilters(filters)), known), filters)
})
