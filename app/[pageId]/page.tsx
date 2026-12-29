import type { Metadata } from 'next'

import { NotionPageRoute } from '@/components/NotionPageRoute'
import { getPageData } from '@/lib/get-page-data'
import { getSiteMap } from '@/lib/get-site-map'
import { isDev, pageUrlOverrides } from '@/lib/config'
import { withoutSiteOwnedPages } from '@/lib/notion/slug'
import { createPageMetadata } from '@/lib/page-metadata'

interface DynamicPageProps {
  params: Promise<{
    pageId: string
  }>
}

export const revalidate = 10
// Use the maximum duration allowed by the Vercel Hobby plan.
export const maxDuration = 60
export const dynamicParams = true

export async function generateStaticParams() {
  if (isDev) {
    return []
  }

  const siteMap = await getSiteMap()
  const pageIds = [
    ...new Set([
      ...Object.keys(siteMap.canonicalPageMap),
      ...Object.keys(pageUrlOverrides)
    ])
  ]

  // Departure from "legacy is untouched" (step 12): the new site owns these
  // pages, and prerendering both overwrote them. Step 14 deletes this route.
  return withoutSiteOwnedPages(pageIds).map((pageId) => ({ pageId }))
}

export async function generateMetadata({
  params
}: DynamicPageProps): Promise<Metadata> {
  const { pageId } = await params

  return createPageMetadata(await getPageData(pageId))
}

export default async function DynamicPage({ params }: DynamicPageProps) {
  const { pageId } = await params
  const pageProps = await getPageData(pageId)

  return <NotionPageRoute pageProps={pageProps} />
}
