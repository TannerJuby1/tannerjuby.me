type Featurable = { featured: boolean; dateAdded: string }

// Featured items, newest first (`dateAdded` is YYYY-MM-DD, so it sorts as text).
export function selectFeatured<T extends Featurable>(
  items: T[],
  limit: number
): T[] {
  return items
    .filter((item) => item.featured)
    .toSorted((a, b) => b.dateAdded.localeCompare(a.dateAdded))
    .slice(0, limit)
}
