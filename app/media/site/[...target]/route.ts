import { notionDataSources } from '@/lib/config'
import { getClient } from '@/lib/notion/data'
import { parseSiteTarget, resolveSiteMedia } from '@/lib/notion/media'
import { mediaResponse } from '@/lib/notion/media-response'
import { fetchSiteImages } from '@/lib/notion/queries'

// `/media/site/avatar` and `/media/site/hero/<n>`: the home page's images, by a
// stable path. Needs no signature: it exposes only the public Site Settings
// images, and the index is validated in `resolveSiteMedia`.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ target: string[] }> }
) {
  const { target } = await params

  // A malformed path costs no Notion request.
  if (!parseSiteTarget(target)) {
    return mediaResponse(undefined)
  }

  const images = await fetchSiteImages(
    getClient(),
    notionDataSources.siteSettings
  )

  return mediaResponse(resolveSiteMedia(images, target))
}
