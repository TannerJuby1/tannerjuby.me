// Pure logic for the portfolio index and project pages: filtering, the URL
// form of the filters, tag counts and project lookup.

import { pickKnown, readQuery, tagCounts } from '../filters/url-filters.ts'

export type PortfolioFilters = { q: string; types: string[]; tags: string[] }

type Searchable = {
  title: string
  types: string[]
  tags: string[]
  timeline: string
  project: string
  summary: string
}

// A visitor can put anything in the address bar, so the query is bounded.
const maxQueryLength = 100
const maxValues = 10

export function filterItems<T extends Searchable>(
  items: T[],
  { q, types, tags }: PortfolioFilters
): T[] {
  const needle = q.trim().toLowerCase()

  return items.filter((item) => {
    if (types.length > 0 && !types.some((type) => item.types.includes(type))) {
      return false
    }
    if (!tags.every((tag) => item.tags.includes(tag))) {
      return false
    }
    if (!needle) {
      return true
    }

    return [item.title, item.summary, item.project, item.timeline, ...item.tags]
      .join('\n')
      .toLowerCase()
      .includes(needle)
  })
}

export { tagCounts }

// An unknown or unpublished slug is simply absent: the caller answers 404.
export function findProject<T extends { slug: string }>(
  items: T[],
  slug: string
): T | undefined {
  return items.find((item) => item.slug === slug)
}

type ParamsReader = {
  get(name: string): string | null
  getAll(name: string): string[]
}

export function readFilters(
  params: ParamsReader,
  known: { types: string[]; tags: string[] }
): PortfolioFilters {
  return {
    q: readQuery(params, maxQueryLength),
    types: pickKnown(params.getAll('type'), known.types, maxValues),
    tags: pickKnown(params.getAll('tag'), known.tags, maxValues)
  }
}

// The query string (without `?`) for a set of filters; empty when none is set.
export function writeFilters({ q, types, tags }: PortfolioFilters): string {
  const params = new URLSearchParams()

  if (q.trim()) params.set('q', q)
  for (const type of types) params.append('type', type)
  for (const tag of tags) params.append('tag', tag)

  return params.toString()
}

// The table of contents counts a heading as the current one once it is within
// this gap below the sticky header.
export const tocGap = 24

// The scroll spy's offset: the header's height (the CSS variable
// `--site-header-height`, set once on the shell) plus the gap. Anything that is
// not a positive pixel length, such as a missing variable, falls back to the
// header's 76px so the spy still works.
export function tocOffset(headerHeight: string): number {
  const px = /^(\d+(?:\.\d+)?)px$/.exec(headerHeight.trim())

  return (px ? Number(px[1]) : 76) + tocGap
}
