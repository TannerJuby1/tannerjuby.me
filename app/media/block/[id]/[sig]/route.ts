import { getClient } from '@/lib/notion/data'
import { resolveBlockMedia } from '@/lib/notion/media'
import { mediaResponse } from '@/lib/notion/media-response'

// Serves one image or file block, fetched from a fresh signed URL. Pages hold only
// this stable, signed path (see lib/notion/media.ts).
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; sig: string }> }
) {
  const { id, sig } = await params

  return mediaResponse(await resolveBlockMedia(getClient(), id, sig))
}
