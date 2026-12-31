import assert from 'node:assert/strict'
import test from 'node:test'

import {
  buildSearchText,
  filterRecipes,
  groupRecipesByType,
  readFilters,
  cardChips,
  orderedTypes,
  recipeTypes,
  authorCounts,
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
    author: string
  }> = {}
) => ({
  slug,
  title: slug,
  overview: '',
  tags: [] as string[],
  types: [] as string[],
  author: '',
  searchText: '',
  ...overrides
})

const none: CookbookFilters = { q: '', types: [], tags: [], authors: [] }

// Shaped like the real Recipes rows, newest first.
const recipes = [
  recipe('jalapeno-popper-meatballs', {
    title: 'Jalapeño Popper Meatballs',
    author: 'Tanner Juby',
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
    author: 'Tracie Juby',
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
    author: 'Tanner Juby',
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
    slugs(
      filterRecipes(recipes, { q: '   ', types: [], tags: [], authors: [] })
    ),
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
    slugs(
      filterRecipes(recipes, {
        q: 'jalapeno',
        types: [],
        tags: [],
        authors: []
      })
    ),
    ['jalapeno-popper-meatballs']
  )
  assert.deepEqual(
    slugs(
      filterRecipes(recipes, {
        q: 'JALAPEÑO',
        types: [],
        tags: [],
        authors: []
      })
    ),
    ['jalapeno-popper-meatballs']
  )
  assert.deepEqual(
    slugs(
      filterRecipes(recipes, {
        q: 'sOURdough',
        types: [],
        tags: [],
        authors: []
      })
    ),
    ['sourdough-bread']
  )
})

test('a word found only in an ingredient name finds its recipe', () => {
  assert.deepEqual(
    slugs(
      filterRecipes(recipes, {
        q: 'heavy cream',
        types: [],
        tags: [],
        authors: []
      })
    ),
    ['chicken-pasta']
  )
  assert.deepEqual(
    slugs(
      filterRecipes(recipes, {
        q: 'scallion',
        types: [],
        tags: [],
        authors: []
      })
    ),
    ['jalapeno-popper-meatballs']
  )
})

test('an alias passed with the names finds the recipe too', () => {
  // the server passes names and aliases together; "green onion" is an alias of Scallion
  assert.deepEqual(
    slugs(
      filterRecipes(recipes, {
        q: 'green onion',
        types: [],
        tags: [],
        authors: []
      })
    ),
    ['jalapeno-popper-meatballs']
  )
})

test('every word of a multi-word query must match, in any order', () => {
  assert.deepEqual(
    slugs(
      filterRecipes(recipes, {
        q: 'pasta penne',
        types: [],
        tags: [],
        authors: []
      })
    ),
    ['chicken-pasta']
  )
  assert.deepEqual(
    slugs(
      filterRecipes(recipes, {
        q: 'pasta bread',
        types: [],
        tags: [],
        authors: []
      })
    ),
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
    slugs(
      filterRecipes(recipes, {
        q: 'cream',
        types: ['Dinner'],
        tags: [],
        authors: []
      })
    ),
    ['jalapeno-popper-meatballs', 'chicken-pasta']
  )
  assert.deepEqual(
    slugs(
      filterRecipes(recipes, {
        q: 'cream',
        types: ['Bread'],
        tags: [],
        authors: []
      })
    ),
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

test('authorCounts lists the most used first, then by name, and skips blank authors', () => {
  assert.deepEqual(authorCounts(recipes), [
    { tag: 'Tanner Juby', count: 2 },
    { tag: 'Tracie Juby', count: 1 }
  ])
  assert.deepEqual(authorCounts([recipe('a'), recipe('b')]), [])
  assert.deepEqual(authorCounts([]), [])
})

test('authors match any-of, an empty list keeps all, and they combine with type, tag and search', () => {
  const by = (authors: string[], more: Partial<CookbookFilters> = {}) =>
    slugs(filterRecipes(recipes, { ...none, ...more, authors }))

  assert.deepEqual(by(['Tracie Juby']), ['sourdough-bread'])
  assert.deepEqual(by(['Tracie Juby', 'Tanner Juby']), [
    'jalapeno-popper-meatballs',
    'sourdough-bread',
    'chicken-pasta'
  ])
  assert.deepEqual(by(['Tanner Juby'], { types: ['Dinner'] }), [
    'jalapeno-popper-meatballs',
    'chicken-pasta'
  ])
  assert.deepEqual(by(['Tanner Juby'], { tags: ['Chicken'] }), [
    'chicken-pasta'
  ])
  assert.deepEqual(by(['Tracie Juby'], { tags: ['Chicken'] }), [])
  assert.deepEqual(by(['Tanner Juby'], { q: 'pasta' }), ['chicken-pasta'])
  assert.deepEqual(
    slugs(
      filterRecipes([recipe('no-author')], {
        ...none,
        authors: ['Tanner Juby']
      })
    ),
    []
  )
})

test('the fixed type order is the chip order', () => {
  assert.deepEqual(recipeTypes, [
    'Bread',
    'Soup',
    'Appetizer',
    'Breakfast',
    'Lunch',
    'Dinner',
    'Side',
    'Salad',
    'Snack',
    'Dessert',
    'Drink'
  ])
})

test('typeCounts keeps the fixed order, only types in use, with their counts', () => {
  assert.deepEqual(typeCounts(recipes), [
    { type: 'Bread', count: 1 },
    { type: 'Dinner', count: 2 }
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

const titled = (id: string, title: string, types: string[]) => ({
  id,
  title,
  types
})

test('groupRecipesByType: the owner order, by first type, Other last, no empty groups', () => {
  const groups = groupRecipesByType([
    titled('1', 'Cookies', ['Dessert']),
    titled('2', 'Eggs', ['Breakfast']),
    titled('3', 'Mystery', []),
    titled('4', 'Brunch thing', ['Brunch']),
    titled('5', 'Stew', ['Soup', 'Dinner']),
    titled('6', 'Steak', ['Dinner']),
    titled('7', 'Rolls', ['Bread']),
    titled('8', 'Lemonade', ['Drink'])
  ])

  assert.deepEqual(
    groups.map(({ type, recipes }) => [type, recipes.map(({ id }) => id)]),
    [
      ['Bread', ['7']],
      ['Soup', ['5']],
      ['Breakfast', ['2']],
      ['Dinner', ['6']],
      ['Dessert', ['1']],
      ['Drink', ['8']],
      ['Other', ['4', '3']]
    ]
  )
})

test('groupRecipesByType: Salad sits between Side and Snack, and a Salad, Lunch recipe goes under Salad', () => {
  const groups = groupRecipesByType([
    titled('1', 'Chips', ['Snack']),
    titled('2', 'Chicken Salad', ['Salad', 'Lunch']),
    titled('3', 'Rice', ['Side'])
  ])

  assert.deepEqual(
    groups.map(({ type, recipes }) => [type, recipes.map(({ id }) => id)]),
    [
      ['Side', ['3']],
      ['Salad', ['2']],
      ['Snack', ['1']]
    ]
  )
})

test('groupRecipesByType: a recipe appears once, under its first known type', () => {
  const groups = groupRecipesByType([titled('1', 'Stew', ['Soup', 'Dinner'])])

  assert.deepEqual(groups, [
    { type: 'Soup', recipes: [titled('1', 'Stew', ['Soup', 'Dinner'])] }
  ])
  assert.deepEqual(groupRecipesByType([]), [])
})

test('groupRecipesByType: an unknown first type is skipped, the first known one decides', () => {
  const groups = groupRecipesByType([
    titled('1', 'Brunch bake', ['Brunch', 'Dinner']),
    titled('2', 'Only unknown', ['Brunch'])
  ])

  assert.deepEqual(
    groups.map(({ type, recipes }) => [type, recipes.map(({ id }) => id)]),
    [
      ['Dinner', ['1']],
      ['Other', ['2']]
    ]
  )
})

test('groupRecipesByType: alphabetical by title inside a group, case-insensitive, digits first', () => {
  const [group] = groupRecipesByType([
    titled('1', 'banana bread', ['Bread']),
    titled('2', 'Apple Bread', ['Bread']),
    titled('3', '7-Up Biscuits', ['Bread']),
    titled('4', 'Cinnamon Rolls', ['Bread'])
  ])

  assert.deepEqual(
    group?.recipes.map(({ title }) => title),
    ['7-Up Biscuits', 'Apple Bread', 'banana bread', 'Cinnamon Rolls']
  )
})

test('groupRecipesByType does not reorder its input', () => {
  const input = [titled('2', 'B', ['Dinner']), titled('1', 'A', ['Dinner'])]

  groupRecipesByType(input)
  assert.deepEqual(
    input.map(({ id }) => id),
    ['2', '1']
  )
})

const params = (search: string) => new URLSearchParams(search)
const known = {
  types: ['Dinner', 'Bread'],
  tags: ['Beef', 'Italian'],
  authors: ['Tanner Juby', 'Tracie Juby']
}

test('readFilters reads q, repeated type and repeated tag', () => {
  assert.deepEqual(
    readFilters(
      params('q=pasta&type=Dinner&tag=Beef&tag=Italian&author=Tracie+Juby'),
      known
    ),
    {
      q: 'pasta',
      types: ['Dinner'],
      tags: ['Beef', 'Italian'],
      authors: ['Tracie Juby']
    }
  )
  assert.deepEqual(readFilters(params(''), known), {
    q: '',
    types: [],
    tags: [],
    authors: []
  })
})

test('readFilters drops unknown, repeated and wrongly-cased values, and does not mix types with tags', () => {
  assert.deepEqual(
    readFilters(
      params('type=Nope&type=Dinner&type=Dinner&type=dinner&tag=Dinner'),
      known
    ),
    { q: '', types: ['Dinner'], tags: [], authors: [] }
  )
  assert.deepEqual(
    readFilters(
      params(
        'author=Nobody&author=Tanner+Juby&author=Tanner+Juby&author=tanner+juby&tag=Tanner+Juby'
      ),
      known
    ),
    { q: '', types: [], tags: [], authors: ['Tanner Juby'] }
  )
})

test('readFilters caps q at 100 characters and each list at 8', () => {
  assert.equal(
    readFilters(params(`q=${'a'.repeat(300)}`), known).q,
    'a'.repeat(100)
  )

  const many = Array.from({ length: 12 }, (_, i) => `T${i}`)
  const url = many.map((t) => `tag=${t}&type=${t}`).join('&')
  const authorUrl = many.map((t) => `author=${t}`).join('&')
  const read = readFilters(params(`${url}&${authorUrl}`), {
    types: many,
    tags: many,
    authors: many
  })

  assert.deepEqual(read.authors, many.slice(0, 8))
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
    { q: '\uFFFD%A', types: ['Dinner'], tags: ['Beef'], authors: [] }
  )
  assert.deepEqual(readFilters(params('q=%&tag=%&type=%'), known), {
    q: '%',
    types: [],
    tags: [],
    authors: []
  })
})

test('writeFilters gives the query string, empty when nothing is set', () => {
  assert.equal(
    writeFilters({
      q: 'pasta',
      types: ['Dinner'],
      tags: ['Beef', 'Italian'],
      authors: []
    }),
    'q=pasta&type=Dinner&tag=Beef&tag=Italian'
  )
  assert.equal(
    writeFilters({
      q: 'pasta',
      types: ['Dinner'],
      tags: ['Beef'],
      authors: ['Tanner Juby', 'Tracie Juby']
    }),
    'q=pasta&type=Dinner&tag=Beef&author=Tanner+Juby&author=Tracie+Juby'
  )
  assert.equal(writeFilters({ q: '   ', types: [], tags: [], authors: [] }), '')
  assert.equal(writeFilters(none), '')
  assert.equal(
    writeFilters({
      q: 'mac & cheese',
      types: ['Side'],
      tags: ['Crock Pot'],
      authors: []
    }),
    'q=mac+%26+cheese&type=Side&tag=Crock+Pot'
  )
})

test('write then read gives back the same filters', () => {
  const filters = {
    q: 'mac & cheese',
    types: ['Dinner'],
    tags: ['Beef', 'Italian'],
    authors: ['Tracie Juby']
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
