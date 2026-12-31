// Pure logic for the cookbook index: the search text, filtering, the URL form of
// the filters and tag counts.

import { pickKnown, readQuery, tagCounts } from '../filters/url-filters.ts'

export { tagCounts }

export type CookbookFilters = {
  q: string
  types: string[]
  tags: string[]
  authors: string[]
}

type Searchable = {
  types: string[]
  tags: string[]
  author: string
  searchText: string
}

// The Type options of the Recipes data source, in the order the chips show and
// the cookbook is grouped (the owner's order, 2026-12-31). A type present in
// the data but missing here is shown after these, sorted.
export const recipeTypes = [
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
]

export function orderedTypes(types: string[]): string[] {
  const known = recipeTypes.filter((type) => types.includes(type))
  const extra = types.filter((type) => !recipeTypes.includes(type)).toSorted()

  return [...known, ...extra]
}

const otherType = 'Other'

const byTitle = (a: { title: string }, b: { title: string }) => {
  const [left, right] = [a.title.toLowerCase(), b.title.toLowerCase()]

  return left < right ? -1 : left > right ? 1 : 0
}

// Recipes grouped by Type, in chip order. A recipe appears once, under its first
// type that is in the fixed list ("first type only" means the first known one:
// ['Brunch', 'Dinner'] goes under Dinner); one with none goes under "Other", last.
// Alphabetical by title inside a group (case-insensitive, plain text, so digits
// come first). Groups with no recipe are left out. The cookbook index and the
// PDFs both use this, so they cannot drift apart.
export function groupRecipesByType<
  R extends { title: string; types: string[] }
>(recipes: R[]): Array<{ type: string; recipes: R[] }> {
  const names = [...recipeTypes, otherType]
  const buckets = new Map(names.map((name) => [name, [] as R[]]))

  for (const recipe of recipes) {
    const name =
      recipe.types.find((type) => recipeTypes.includes(type)) ?? otherType

    buckets.get(name)?.push(recipe)
  }

  return names.flatMap((type) => {
    const group = buckets.get(type) ?? []

    return group.length > 0 ? [{ type, recipes: group.toSorted(byTitle) }] : []
  })
}

// The types in use, in chip order, each with how many recipes have it.
export function typeCounts(items: { types: string[] }[]) {
  const counts = new Map<string, number>()

  for (const { types } of items) {
    for (const type of types) {
      counts.set(type, (counts.get(type) ?? 0) + 1)
    }
  }

  return orderedTypes([...counts.keys()]).map((type) => ({
    type,
    count: counts.get(type)!
  }))
}

// The authors in use, each with how many recipes have it (a recipe has at most
// one, and none is skipped). Same shape and order as `tagCounts`.
export function authorCounts(items: { author: string }[]) {
  return tagCounts(
    items.map(({ author }) => ({ tags: author ? [author] : [] }))
  )
}

// A visitor can put anything in the address bar, so the query is bounded.
const maxQueryLength = 100
const maxValues = 8

// Lowercase with accents removed, so "jalapeno" finds "Jalapeño".
function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

// Everything a visitor may search for in one recipe. `ingredientNames` are the
// names and aliases of its ingredients, so "heavy cream" finds the recipe.
export function buildSearchText(
  recipe: {
    title: string
    overview: string
    tags: string[]
    types: string[]
  },
  ingredientNames: string[]
): string {
  return [
    recipe.title,
    recipe.overview,
    ...recipe.types,
    ...recipe.tags,
    ...ingredientNames
  ]
    .filter(Boolean)
    .join('\n')
}

// Every word of the query must appear somewhere; any selected type matches;
// every selected tag must match; any selected author matches.
export function filterRecipes<T extends Searchable>(
  items: T[],
  { q, types, tags, authors }: CookbookFilters
): T[] {
  const words = fold(q).split(/\s+/).filter(Boolean)

  return items.filter((item) => {
    if (types.length > 0 && !types.some((type) => item.types.includes(type))) {
      return false
    }
    if (!tags.every((tag) => item.tags.includes(tag))) {
      return false
    }

    if (authors.length > 0 && !authors.includes(item.author)) {
      return false
    }

    const haystack = fold(item.searchText)

    return words.every((word) => haystack.includes(word))
  })
}

type ParamsReader = {
  get(name: string): string | null
  getAll(name: string): string[]
}

export function readFilters(
  params: ParamsReader,
  known: { types: string[]; tags: string[]; authors: string[] }
): CookbookFilters {
  return {
    q: readQuery(params, maxQueryLength),
    types: pickKnown(params.getAll('type'), known.types, maxValues),
    tags: pickKnown(params.getAll('tag'), known.tags, maxValues),
    authors: pickKnown(params.getAll('author'), known.authors, maxValues)
  }
}

// The query string (without `?`) for a set of filters; empty when none is set.
export function writeFilters({
  q,
  types,
  tags,
  authors
}: CookbookFilters): string {
  const params = new URLSearchParams()

  if (q.trim()) params.set('q', q)
  for (const type of types) params.append('type', type)
  for (const tag of tags) params.append('tag', tag)
  for (const author of authors) params.append('author', author)

  return params.toString()
}

export type CardChip = { label: string; kind: 'type' | 'tag' }

// The chips a card shows: types first, then tags, `max` in all.
export function cardChips(
  types: string[],
  tags: string[],
  max: number
): CardChip[] {
  return [
    ...types.map((label) => ({ label, kind: 'type' as const })),
    ...tags.map((label) => ({ label, kind: 'tag' as const }))
  ].slice(0, max)
}
