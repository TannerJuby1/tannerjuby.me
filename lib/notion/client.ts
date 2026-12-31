import { Client } from '@notionhq/client'

import { createThrottledFetch, type ThrottleOptions } from './throttle.ts'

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
  // Minimum gap between request starts. Applied by default to the global
  // fetch; a custom `fetch` is used as given unless this is set too.
  throttleMs?: number
}

// One throttle for the whole process: clients are created often (nearly every
// getter call), so a per-client throttle would not space anything. It calls
// `globalThis.fetch` at request time, so stubbing the global still works.
let sharedThrottle: typeof globalThis.fetch | undefined

function getSharedThrottle(): typeof globalThis.fetch {
  sharedThrottle ??= createThrottledFetch({
    fetch: (...args) => globalThis.fetch(...args)
  })
  return sharedThrottle
}

export function createNotionClient(
  auth: string,
  options: NotionClientOptions = {}
): Client {
  const { fetch: custom, throttleMs, ...rest } = options
  let fetch = custom
  if (!custom && throttleMs === undefined) {
    fetch = getSharedThrottle()
  } else if (!custom || throttleMs !== undefined) {
    const throttle: ThrottleOptions = {
      fetch: custom ?? ((...args) => globalThis.fetch(...args))
    }
    if (throttleMs !== undefined) throttle.minIntervalMs = throttleMs
    fetch = createThrottledFetch(throttle)
  }
  return new Client({ auth, notionVersion, retry: notionRetry, ...rest, fetch })
}
