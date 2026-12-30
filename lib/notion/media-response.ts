import type { MediaTarget } from './media.ts'

// Why bytes and not a 307 to the signed URL: Next's image optimizer reads a
// local path internally and does not follow redirects, so a redirect would
// leave every `next/image` on the site broken. Serving the bytes keeps the
// stable path, and the optimizer caches the result per size.
const cacheControl = 'public, max-age=300, s-maxage=300'

// The only host Notion's file URLs were seen on (all 20 image and file blocks,
// checked live 2026-12-29). Anything else is refused rather than fetched, so a
// block can never make the server request an arbitrary address. If Notion moves
// files to another host, add it here.
const allowedHosts = new Set(['prod-files-secure.s3.us-west-2.amazonaws.com'])

// Safe to show inline. SVG is left out on purpose: it can carry script.
const inlineTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/avif'
])

const defaultMaxBytes = 20 * 1024 * 1024
const defaultTimeoutMs = 10_000

const empty = (status: number) => new Response(null, { status })

function isAllowed(url: string): boolean {
  try {
    const { protocol, hostname, username, password } = new URL(url)

    return (
      protocol === 'https:' &&
      allowedHosts.has(hostname) &&
      !username &&
      !password
    )
  } catch {
    return false
  }
}

// Passes bytes through and errors the stream once more than `limit` have gone by.
function limitBytes(limit: number) {
  let seen = 0

  return new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      seen += chunk.byteLength
      if (seen > limit) {
        controller.error(new Error('media too large'))
        return
      }
      controller.enqueue(chunk)
    }
  })
}

type MediaOptions = {
  fetchImpl?: typeof fetch
  maxBytes?: number
  timeoutMs?: number
}

export async function mediaResponse(
  target: MediaTarget | undefined,
  {
    fetchImpl = fetch,
    maxBytes = defaultMaxBytes,
    timeoutMs = defaultTimeoutMs
  }: MediaOptions = {}
): Promise<Response> {
  // The same empty 404 for every refusal, so a caller learns nothing.
  if (!target || !isAllowed(target.url)) {
    return empty(404)
  }

  let upstream: Response
  try {
    upstream = await fetchImpl(target.url, {
      // A redirect would leave the allowed host unchecked, so none is followed.
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs)
    })
  } catch {
    // The error text can contain the signed URL, so it is not passed on.
    return empty(502)
  }

  const declared = Number(upstream.headers.get('Content-Length'))

  if (!upstream.ok || !upstream.body || declared > maxBytes) {
    await upstream.body?.cancel()
    return empty(502)
  }

  const upstreamType = upstream.headers
    .get('Content-Type')
    ?.split(';')[0]
    ?.trim()
    .toLowerCase()
  const inline = upstreamType !== undefined && inlineTypes.has(upstreamType)
  const headers = new Headers({
    'Content-Type': inline ? upstreamType : 'application/octet-stream',
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
    // These files are served from our own origin, so they may not run anything.
    'Content-Security-Policy': "default-src 'none'; sandbox"
  })

  if (!inline) {
    headers.set('Content-Disposition', 'attachment')
  }

  return new Response(upstream.body.pipeThrough(limitBytes(maxBytes)), {
    status: 200,
    headers
  })
}
