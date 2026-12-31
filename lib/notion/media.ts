import { createHmac, timingSafeEqual } from 'node:crypto'

import type { Client } from '@notionhq/client'

import { coverImageProperty, firstHostedFileUrl } from './properties.ts'
import type { NotionImage } from './types.ts'

// Images and files are addressed by a stable path, never by Notion's signed
// URL (which expires within the hour). The path carries an HMAC of the block id
// so only blocks this site rendered can be requested.
//
// No new secret: the HMAC key is derived from the Notion token under a label,
// so the token itself is never used directly as a key. This module does not
// import `server-only` so tests can load it; nothing client-side imports it.
const keyLabel = 'tannerjuby.me/media-signature/v1'

function getToken(): string {
  const token = process.env.NOTION_TOKEN

  if (!token) {
    throw new Error('NOTION_TOKEN is not set (needed to sign media paths).')
  }

  return token
}

export function signMedia(blockId: string, token: string): string {
  const key = createHmac('sha256', token).update(keyLabel).digest()

  return createHmac('sha256', key).update(blockId).digest('hex')
}

export function verifyMedia(
  blockId: string,
  signature: string,
  token: string
): boolean {
  const expected = Buffer.from(signMedia(blockId, token))
  const given = Buffer.from(signature)

  // timingSafeEqual throws on different lengths; a wrong length is just wrong.
  return given.length === expected.length && timingSafeEqual(given, expected)
}

export function mediaPath(blockId: string, token = getToken()): string {
  return `/media/block/${blockId}/${signMedia(blockId, token)}`
}

// A page cover is signed under its own label, so a block signature cannot open
// a cover and the other way round (page and block ids share one id space).
export const coverLabel = 'cover:'

export function coverSignature(pageId: string, token = getToken()): string {
  return signMedia(`${coverLabel}${pageId}`, token)
}

export function coverPath(pageId: string, token = getToken()): string {
  return `/media/page/${pageId}/${coverSignature(pageId, token)}`
}

// A page that has a Notion-hosted cover, as the path its card or banner uses.
export function coverSrc(page: {
  id: string
  hasCover: boolean
}): string | undefined {
  return page.hasCover ? coverPath(page.id) : undefined
}

type NotionReader = Pick<Client, 'blocks'>

export interface MediaTarget {
  url: string
}

// Verifies first (a bad signature costs no Notion request), then asks Notion
// for the block once to get a fresh signed URL. Only image and file blocks.
export async function resolveBlockMedia(
  client: NotionReader,
  blockId: string,
  signature: string,
  token = getToken()
): Promise<MediaTarget | undefined> {
  if (!verifyMedia(blockId, signature, token)) {
    return undefined
  }

  let block
  try {
    block = await client.blocks.retrieve({ block_id: blockId })
  } catch (err) {
    if ((err as { code?: string }).code === 'object_not_found') {
      return undefined
    }
    throw err
  }

  if (!('type' in block)) {
    return undefined
  }

  const media =
    block.type === 'image'
      ? block.image
      : block.type === 'file'
        ? block.file
        : undefined

  if (!media) {
    return undefined
  }

  return {
    url: media.type === 'external' ? media.external.url : media.file.url
  }
}

// A Notion id, dashed or not: 32 hex digits. Anything else is not a page.
const notionId =
  /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i

// Checks the id's shape, then the signature, then reads the page once for a fresh signed URL. Only a
// Notion-hosted (`file`) cover is served: an external cover is someone else's
// server and is refused, like a missing one.
export async function resolvePageCover(
  client: Pick<Client, 'pages'>,
  pageId: string,
  signature: string,
  token = getToken()
): Promise<MediaTarget | undefined> {
  if (
    !notionId.test(pageId) ||
    !verifyMedia(`${coverLabel}${pageId}`, signature, token)
  ) {
    return undefined
  }

  let page
  try {
    page = await client.pages.retrieve({ page_id: pageId })
  } catch (err) {
    if ((err as { code?: string }).code === 'object_not_found') {
      return undefined
    }
    throw err
  }

  const uploaded =
    'properties' in page
      ? firstHostedFileUrl(page.properties[coverImageProperty])
      : undefined

  if (uploaded) {
    return { url: uploaded }
  }

  return 'cover' in page && page.cover?.type === 'file'
    ? { url: page.cover.file.url }
    : undefined
}

const digits = /^(0|[1-9]\d*)$/

type SiteTarget = { kind: 'avatar' } | { kind: 'hero'; index: number }

// `segments` are the path parts after /media/site: `avatar` or `hero/<n>`.
// Shape is checked here, before any Notion read; range is checked against the data.
export function parseSiteTarget(segments: string[]): SiteTarget | undefined {
  const [kind, index, ...rest] = segments

  if (kind === 'avatar' && index === undefined) {
    return { kind }
  }
  if (kind === 'hero' && index !== undefined && rest.length === 0) {
    return digits.test(index) ? { kind, index: Number(index) } : undefined
  }
  return undefined
}

export function resolveSiteMedia(
  settings: { avatar?: NotionImage; heroImages: NotionImage[] },
  segments: string[]
): MediaTarget | undefined {
  const target = parseSiteTarget(segments)
  const image =
    target?.kind === 'avatar'
      ? settings.avatar
      : target && settings.heroImages[target.index]

  return image ? { url: image.url } : undefined
}
