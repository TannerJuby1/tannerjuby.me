import { revalidateTag } from 'next/cache'

import { notionDataSources } from '@/lib/config'
import { tagsForEvent, verifySignature } from '@/lib/notion/webhook'

// A webhook delivery changes with every call and must never be cached.
export const dynamic = 'force-dynamic'

const headers = { 'Cache-Control': 'no-store' }

const reply = (status: number, body: Record<string, unknown> = {}) =>
  Response.json(body, { status, headers })

function parse(rawBody: string): unknown {
  try {
    return JSON.parse(rawBody)
  } catch {
    return undefined
  }
}

// Notion events are small; anything bigger is not one. Checked before any
// signature work, both on the declared length and on what is actually read.
const maxBytes = 64 * 1024

// The raw text, or undefined once the body passes the cap (reading stops there).
async function readCapped(request: Request): Promise<string | undefined> {
  if (Number(request.headers.get('content-length')) > maxBytes) {
    return undefined
  }

  const decoder = new TextDecoder()
  let text = ''
  let size = 0

  if (request.body) {
    for await (const chunk of request.body) {
      size += chunk.byteLength
      if (size > maxBytes) {
        // Leaving the loop cancels the stream, so nothing more is read.
        return undefined
      }
      text += decoder.decode(chunk, { stream: true })
    }
  }

  return text + decoder.decode()
}

export async function POST(request: Request) {
  // The raw text first: the signature covers these exact bytes.
  const rawBody = await readCapped(request)

  if (rawBody === undefined) {
    return reply(413, { error: 'Body too large.' })
  }

  const signature = request.headers.get('x-notion-signature')
  const secret = process.env.NOTION_WEBHOOK_SECRET
  const payload = parse(rawBody)

  // Subscription handshake: Notion sends a token. It may arrive signed (with
  // that same token) or unsigned. While no secret is set the owner needs to
  // read it from the log once; once a secret is set, only an unsigned one
  // counts, so a signed body is always verified and never logged.
  if (
    (!signature || !secret) &&
    typeof payload === 'object' &&
    payload !== null &&
    'verification_token' in payload
  ) {
    if (!secret) {
      console.log(
        `Notion webhook verification token: ${String(payload.verification_token)}`
      )
    }
    return reply(200)
  }

  // Fail closed: without a secret nothing can be verified.
  if (!secret) {
    return reply(503, { error: 'Webhook secret is not configured.' })
  }
  if (!(await verifySignature(rawBody, signature, secret))) {
    return reply(401, { error: 'Invalid signature.' })
  }

  const tags = [...new Set(tagsForEvent(payload, notionDataSources))]

  for (const tag of tags) {
    revalidateTag(tag, { expire: 0 })
  }

  return reply(200, { tags })
}
