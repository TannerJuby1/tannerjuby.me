import { verifyWebhookSignature } from '@notionhq/client'

// Pure helpers for the Notion webhook route. No `server-only` or config import
// so node:test can load it; the route passes `notionDataSources` in.
// The tag names are the contract in lib/notion/data.ts (`notionTags`).
const everything = 'notion'

export interface DataSourceIds {
  cookbook: string
  portfolio: string
  siteSettings: string
  ingredients: string
  recipeIngredients: string
  resumeEntries: string
  skillGroups: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

// The data source an event is about: the parent of a page event, or the
// entity itself for a `data_source.*` event.
function eventDataSourceId(payload: unknown): string | undefined {
  if (!isRecord(payload)) return undefined

  const { entity, data } = payload

  if (isRecord(entity) && entity.type === 'data_source') {
    return typeof entity.id === 'string' ? entity.id : undefined
  }

  const parent = isRecord(data) ? data.parent : undefined
  const id = isRecord(parent) ? parent.data_source_id : undefined

  return typeof id === 'string' ? id : undefined
}

// The cache tags a signed event should expire. Never empty: an event we cannot
// place (unknown parent, moved or deleted page) expires everything.
export function tagsForEvent(
  payload: unknown,
  sources: DataSourceIds
): string[] {
  const id = eventDataSourceId(payload)
  const type = isRecord(payload) ? payload.type : undefined

  if (id === undefined || type === 'page.moved') return [everything]

  switch (id) {
    case sources.cookbook:
    case sources.ingredients:
    case sources.recipeIngredients:
      return ['notion-recipes']
    case sources.portfolio:
      return ['notion-portfolio']
    case sources.resumeEntries:
    case sources.skillGroups:
      return ['notion-resume']
    case sources.siteSettings:
      return ['notion-site']
    default:
      return [everything]
  }
}

// HMAC-SHA256 of the raw body, `X-Notion-Signature: sha256=<hex>`. The SDK
// compares in constant time; anything that throws is simply not valid.
export async function verifySignature(
  rawBody: string,
  header: string | null | undefined,
  token: string
): Promise<boolean> {
  try {
    return await verifyWebhookSignature({
      body: rawBody,
      signature: header,
      verificationToken: token
    })
  } catch {
    return false
  }
}
