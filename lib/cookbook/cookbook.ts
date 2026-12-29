// Pure logic for the cookbook index: the search text, filtering, the URL form of
// the filters and tag counts.

import { pickKnown, readQuery, tagCounts } from '../filters/url-filters.ts'

export { tagCounts }

export type CookbookFilters = { q: string; tags: string[] }

type Searchable = { tags: string[]; searchText: string }

// A visitor can put anything in the address bar, so the query is bounded.
const maxQueryLength = 100
const maxTags = 8

// Lowercase with accents removed, so "jalapeno" finds "Jalapeño".
function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

// Everything a visitor may search for in one recipe. `ingredientNames` are the
// names and aliases of its ingredients, so "heavy cream" finds the recipe.
export function buildSearchText(
  recipe: { title: string; overview: string; tags: string[] },
  ingredientNames: string[]
): string {
  return [recipe.title, recipe.overview, ...recipe.tags, ...ingredientNames]
    .filter(Boolean)
    .join('\n')
}

// Every word of the query must appear somewhere; every selected tag must match.
export function filterRecipes<T extends Searchable>(
  items: T[],
  { q, tags }: CookbookFilters
): T[] {
  const words = fold(q).split(/\s+/).filter(Boolean)

  return items.filter((item) => {
    if (!tags.every((tag) => item.tags.includes(tag))) {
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
  knownTags: string[]
): CookbookFilters {
  return {
    q: readQuery(params, maxQueryLength),
    tags: pickKnown(params.getAll('tag'), knownTags, maxTags)
  }
}

// The query string (without `?`) for a set of filters; empty when none is set.
export function writeFilters({ q, tags }: CookbookFilters): string {
  const params = new URLSearchParams()

  if (q.trim()) params.set('q', q)
  for (const tag of tags) params.append('tag', tag)

  return params.toString()
}
