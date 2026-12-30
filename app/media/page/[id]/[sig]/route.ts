import { getClient } from '@/lib/notion/data'
import { resolvePageCover } from '@/lib/notion/media'
import { mediaResponse } from '@/lib/notion/media-response'

// Serves one page's Notion-hosted cover, fetched from a fresh signed URL. Cards
// and banners hold only this stable, signed path (see lib/notion/media.ts).
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; sig: string }> }
) {
  const { id, sig } = await params

  return mediaResponse(await resolvePageCover(getClient(), id, sig))
}
