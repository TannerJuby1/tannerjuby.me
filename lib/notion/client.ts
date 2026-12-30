import { Client } from '@notionhq/client'

// Pinned on purpose: the SDK's own default is older, and the response shapes
// (for example `filter_properties`) differ between versions.
export const notionVersion = '2026-12-01'

// Notion allows about 3 requests a second per token, and a build prerenders
// many pages at once, so 429s are expected. The SDK honours `Retry-After` on a
// 429 (capped at maxRetryDelayMs) and otherwise backs off with jitter; its
// default of 2 retries is too few.
export const notionRetry = {
  maxRetries: 8,
  initialRetryDelayMs: 1000,
  maxRetryDelayMs: 30000
}

export type NotionClientOptions = {
  fetch?: typeof globalThis.fetch
  retry?: typeof notionRetry
}

export function createNotionClient(
  auth: string,
  options: NotionClientOptions = {}
): Client {
  return new Client({ auth, notionVersion, retry: notionRetry, ...options })
}
