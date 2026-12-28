// Same rules the previous renderer (notion-utils) used, so existing URLs keep
// working: an explicit `Slug` property wins, otherwise the title is normalised.
// Re-implemented here because notion-utils is scheduled for removal.
export function normalizeTitle(title: string | null | undefined): string {
  return (title || '')
    .replaceAll(' ', '-')
    .replaceAll(/[^\dA-Za-z　-〿ぁ-ゖァ-ー一-鿿가-힯-]/g, '')
    .replaceAll('--', '-')
    .replace(/-$/, '')
    .replace(/^-/, '')
    .trim()
    .toLowerCase()
}

export function getPageSlug(
  title: string | null | undefined,
  slugProperty?: string | null
): string {
  const explicit = normalizeTitle(slugProperty)
  return explicit || normalizeTitle(title)
}
