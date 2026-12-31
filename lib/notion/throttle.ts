// Notion allows about 3 requests a second per token. Retrying after a 429 is
// not enough on its own, so this spaces the start of every request in the
// process at least `minIntervalMs` apart, however many callers are waiting.

// Deliberately conservative: about 1.3 requests a second, less than half of
// Notion's roughly 3 a second average. Build time does not matter, rate limits
// do, and other processes (another build, a dev server) may share the token.
export const defaultMinIntervalMs = 750

export type ThrottleOptions = {
  fetch?: typeof globalThis.fetch
  minIntervalMs?: number
  now?: () => number
  sleep?: (ms: number) => Promise<void>
}

const realSleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms))

export function createThrottledFetch({
  fetch = globalThis.fetch,
  minIntervalMs = defaultMinIntervalMs,
  now = Date.now,
  sleep = realSleep
}: ThrottleOptions = {}): typeof globalThis.fetch {
  // The earliest time the next request may start. Each caller reserves its
  // slot synchronously, so slots are handed out in arrival order.
  let nextSlot = 0

  const throttled = async (...args: Parameters<typeof globalThis.fetch>) => {
    const slot = Math.max(now(), nextSlot)
    nextSlot = slot + minIntervalMs
    const wait = slot - now()
    if (wait > 0) await sleep(wait)
    return fetch(...args)
  }
  return throttled as typeof globalThis.fetch
}
