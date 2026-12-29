// Pieces shared by the portfolio and cookbook filters: the tag counts and the
// bounded reading of `q` and repeated URL values.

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

// Only values that exist in the data are kept (so a stale or hand-edited link
// cannot select something that is not there), without repeats, up to a limit.
export function pickKnown(
  values: string[],
  known: string[],
  max: number
): string[] {
  const allowed = new Set(known)

  return [...new Set(values.filter((value) => allowed.has(value)))].slice(
    0,
    max
  )
}

// A visitor can put anything in the address bar, so the query is bounded.
// Never throws: URLSearchParams turns bad percent-encoding into U+FFFD instead.
export function readQuery(
  params: { get(name: string): string | null },
  maxLength: number
): string {
  return (params.get('q') ?? '').slice(0, maxLength)
}
