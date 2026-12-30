// The generated site image (app/opengraph-image.tsx), the fallback for every
// page without a cover. Relative: `metadataBase` makes it absolute.
export const siteImage = '/opengraph-image'

type PageMetadata = {
  title: string
  description?: string
  // the page's own path, e.g. `/cookbook/pie-crust`
  path: string
  // a cover's path (relative, made absolute by the root layout's `metadataBase`);
  // without one the site image from `app/opengraph-image.tsx` applies
  image?: string
}

export function buildPageMetadata({
  title,
  description,
  path,
  image
}: PageMetadata) {
  const text = description || undefined
  const images = [image ?? siteImage]

  return {
    title,
    description: text,
    alternates: { canonical: path },
    openGraph: {
      url: path,
      type: 'website' as const,
      title,
      description: text,
      images
    },
    twitter: {
      card: 'summary_large_image' as const,
      title,
      description: text,
      images
    }
  }
}
