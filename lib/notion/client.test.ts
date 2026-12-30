import assert from 'node:assert/strict'
import test from 'node:test'

import nextConfig from '../../next.config.js'
import { createNotionClient, notionRetry } from './client.ts'

const rateLimited = () =>
  new Response(
    JSON.stringify({
      object: 'error',
      status: 429,
      code: 'rate_limited',
      message: 'rate limited'
    }),
    {
      status: 429,
      headers: { 'content-type': 'application/json', 'retry-after': '0' }
    }
  )

const ok = () =>
  new Response(
    JSON.stringify({ object: 'user', id: 'user-1', type: 'bot', bot: {} }),
    { status: 200, headers: { 'content-type': 'application/json' } }
  )

// Answers 429 `limited` times, then 200. Counts every call.
function fakeFetch(limited: number) {
  const state = { calls: 0 }
  const fetch = async () => {
    state.calls += 1
    return state.calls <= limited ? rateLimited() : ok()
  }
  return { state, fetch: fetch as unknown as typeof globalThis.fetch }
}

// The delays are tiny here; the attempt count comes from the default retry.
const fast = { initialRetryDelayMs: 1, maxRetryDelayMs: 2 }

test('the retry policy is patient with rate limits', () => {
  assert.equal(notionRetry.maxRetries, 8)
  assert.equal(notionRetry.initialRetryDelayMs, 1000)
  assert.equal(notionRetry.maxRetryDelayMs, 30000)
})

test('succeeds after four 429s with the default retry count', async () => {
  const { state, fetch } = fakeFetch(4)
  const client = createNotionClient('secret_test_token_not_real', {
    fetch,
    retry: { ...notionRetry, ...fast }
  })
  const user = await client.users.me({})
  assert.equal(user.id, 'user-1')
  assert.equal(state.calls, 5)
})

test('gives up after 1 call plus 8 retries', async () => {
  const { state, fetch } = fakeFetch(100)
  const client = createNotionClient('secret_test_token_not_real', {
    fetch,
    retry: { ...notionRetry, ...fast }
  })
  await assert.rejects(client.users.me({}))
  assert.equal(state.calls, 9)
})

test('static generation is serial and retried, with a per-page timeout', () => {
  const experimental = nextConfig.experimental as Record<string, unknown>
  assert.equal(experimental.staticGenerationMaxConcurrency, 1)
  assert.equal(experimental.staticGenerationMinPagesPerWorker, 1000)
  assert.equal(experimental.staticGenerationRetryCount, 2)
  assert.equal(nextConfig.staticPageGenerationTimeout, 300)
})
