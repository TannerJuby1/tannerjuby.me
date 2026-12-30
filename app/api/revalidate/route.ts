import { createHash, timingSafeEqual } from 'node:crypto'

import { revalidateTag } from 'next/cache'

// Manual refresh for a missed webhook. Never cached.
export const dynamic = 'force-dynamic'

const headers = { 'Cache-Control': 'no-store' }

const reply = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers })

// Tag names are the contract in lib/notion/data.ts (`notionTags`).
const tags = {
  recipes: 'notion-recipes',
  portfolio: 'notion-portfolio',
  resume: 'notion-resume',
  site: 'notion-site'
} as const

function isTagName(name: string): name is keyof typeof tags {
  return Object.hasOwn(tags, name)
}

// Hash both sides so the lengths match and the compare is constant time.
function sameSecret(given: string, expected: string): boolean {
  const digest = (value: string) => createHash('sha256').update(value).digest()

  return timingSafeEqual(digest(given), digest(expected))
}

export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET

  // Fail closed. The secret is only accepted in the header: URLs get logged.
  if (!secret) {
    return reply(503, { error: 'Revalidation secret is not configured.' })
  }

  const given = /^Bearer (.+)$/.exec(
    request.headers.get('authorization') ?? ''
  )?.[1]

  if (!given || !sameSecret(given, secret)) {
    return reply(401, { error: 'Unauthorized.' })
  }

  const name = new URL(request.url).searchParams.get('tag')
  const tag =
    name === null ? 'notion' : isTagName(name) ? tags[name] : undefined

  if (!tag) {
    return reply(400, {
      error: `Unknown tag. Use ${Object.keys(tags).join(', ')}.`
    })
  }

  revalidateTag(tag, { expire: 0 })

  return reply(200, { tags: [tag] })
}
