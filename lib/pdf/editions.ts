import type { Recipe } from '../notion/types.ts'

// The one list of cookbook PDFs: the routes build from it and the Download menu
// (step 7) reads it.
export interface Edition {
  key: 'all' | 'family' | 'grandma'
  title: string
  file: string
  // Exact Original Author names that belong in it; undefined takes every recipe.
  authors?: string[]
}

// The twelve contributors of the 2006 family book, and Tanner.
export const familyAuthors = [
  'Tammy Hoffman',
  'Grandma Juby',
  'Tracie Juby',
  'Gayle Ann Bell',
  'Lindsey Dingman',
  'Kathy Juby',
  'Great Grandma Spires',
  'Great Grandpa Spires',
  'Patrick Dingman',
  'Shelby Handsborough',
  'Holly Anne',
  'Ame Hoffman',
  'Tanner Juby'
]

export const editions: Edition[] = [
  { key: 'all', title: 'The Tanner Juby Cookbook', file: 'juby-cookbook.pdf' },
  {
    key: 'family',
    title: 'The Juby Family Cookbook',
    file: 'juby-family-cookbook.pdf',
    authors: familyAuthors
  },
  {
    key: 'grandma',
    title: "Grandma Juby's Cookbook",
    file: 'grandma-juby-recipes.pdf',
    authors: ['Grandma Juby']
  }
]

const normal = (name: string) => name.trim().toLowerCase()

export function selectRecipes(edition: Edition, recipes: Recipe[]): Recipe[] {
  const { authors } = edition

  if (!authors) {
    return recipes
  }

  const names = new Set(authors.map(normal))

  // An empty author is "" after trimming and is never in the set.
  return recipes.filter(({ originalAuthor }) =>
    names.has(normal(originalAuthor))
  )
}

export function availableEditions(recipes: Recipe[]): Edition[] {
  return editions.filter(
    (edition) => selectRecipes(edition, recipes).length > 0
  )
}

// What the Download menu shows: plain data, safe to pass to a client component.
export function downloadLinks(recipes: Recipe[]) {
  return availableEditions(recipes).map((edition) => ({
    key: edition.key,
    title: edition.title,
    href: `/downloads/${edition.file}`,
    file: edition.file,
    count: selectRecipes(edition, recipes).length
  }))
}

export type DownloadLink = ReturnType<typeof downloadLinks>[number]

export function findEdition(key: Edition['key']): Edition {
  const edition = editions.find((candidate) => candidate.key === key)

  if (!edition) {
    throw new Error(`No edition "${key}"`)
  }

  return edition
}
