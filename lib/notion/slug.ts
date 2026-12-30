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

// Recipes are served at the site root, as the old site did, until cutover.
export function getPagePath(slug: string): string {
  return `/${slug}`
}

// The cookbook index.
export const cookbookPath = '/cookbook'

// A recipe's permanent address, under the cookbook (like /portfolio/<slug>).
// The old root URL is a permanent redirect to here (lib/legacy-redirects.json);
// every link goes through this helper.
export function getRecipePath(slug: string): string {
  return `${cookbookPath}/${slug}`
}

// The resume page.
export const resumePath = '/resume'

// The portfolio index, and the parent of every project path.
export const portfolioIndexPath = '/portfolio'

// Project pages live under /portfolio. This is their permanent address; at
// the old root URL redirects here (lib/legacy-redirects.json).
export function getProjectPath(slug: string): string {
  return `${portfolioIndexPath}/${slug}`
}
