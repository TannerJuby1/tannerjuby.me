// Pure logic for the portfolio index and project pages: filtering, the URL
// form of the filters, tag counts and project lookup.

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

// Most used first, then alphabetical, so the filter control lists the useful tags on top.
export function tagCounts(items: { tags: string[] }[]) {
  const counts = new Map<string, number>()

  for (const { tags } of items) {
    for (const tag of tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1)
    }
  }

  return [...counts]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
}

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

// Only values that exist in the data are kept (so a stale or hand-edited link
// cannot select something that is not there), without repeats, up to a limit.
function pickKnown(values: string[], known: string[]): string[] {
  const allowed = new Set(known)

  return [...new Set(values.filter((value) => allowed.has(value)))].slice(
    0,
    maxValues
  )
}

// Never throws: URLSearchParams turns bad percent-encoding into U+FFFD instead.
export function readFilters(
  params: ParamsReader,
  known: { types: string[]; tags: string[] }
): PortfolioFilters {
  return {
    q: (params.get('q') ?? '').slice(0, maxQueryLength),
    types: pickKnown(params.getAll('type'), known.types),
    tags: pickKnown(params.getAll('tag'), known.tags)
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

// The project URL is typed into Notion by hand; only https is linked.
export function safeProjectUrl(url: string | undefined): string | undefined {
  if (!url) {
    return undefined
  }

  try {
    const parsed = new URL(url)
    // credentials in a link are a phishing shape and would be sent along
    const plain = !parsed.username && !parsed.password

    return parsed.protocol === 'https:' && plain ? parsed.href : undefined
  } catch {
    return undefined
  }
}
