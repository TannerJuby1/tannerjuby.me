import { signWebhookPayload } from '@notionhq/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Only next/cache and the secret env are faked; the route, the signature check
// and the event mapping are the real ones.
const cache = vi.hoisted(() => ({
  revalidateTag: vi.fn<(tag: string, profile: { expire: number }) => void>()
}))

vi.mock('next/cache', () => cache)

import { notionDataSources } from '../../../../lib/config'
import { POST } from './route'

const secret = 'secret_test_token_not_real'

const send = (body: string, headers: Record<string, string> = {}) =>
  POST(
    new Request('http://localhost/api/revalidate/notion', {
      method: 'POST',
      body,
      headers
    })
  )

const event = (dataSourceId: string) =>
  JSON.stringify({
    type: 'page.properties_updated',
    entity: { id: 'page-1', type: 'page' },
    data: { parent: { type: 'database', data_source_id: dataSourceId } }
  })

const signed = async (body: string, token = secret) => ({
  'x-notion-signature': await signWebhookPayload({
    body,
    verificationToken: token
  })
})

beforeEach(() => {
  process.env.NOTION_WEBHOOK_SECRET = secret
  cache.revalidateTag.mockReset()
})

afterEach(() => {
  delete process.env.NOTION_WEBHOOK_SECRET
  vi.restoreAllMocks()
})

describe('POST /api/revalidate/notion', () => {
  it('rejects a body over the cap with 413 before any signature work', async () => {
    const big = JSON.stringify({ pad: 'x'.repeat(70 * 1024) })
    const res = await send(big, await signed(big))

    expect(res.status).toBe(413)
    expect(cache.revalidateTag).not.toHaveBeenCalled()
  })

  it('rejects an oversize Content-Length without reading the body', async () => {
    const res = await send('{}', { 'content-length': String(1024 * 1024) })

    expect(res.status).toBe(413)
    expect(cache.revalidateTag).not.toHaveBeenCalled()
  })

  it('still accepts a normal body just under the cap', async () => {
    const body = JSON.stringify({
      ...JSON.parse(event(notionDataSources.cookbook)),
      pad: 'x'.repeat(60 * 1024)
    })
    const res = await send(body, await signed(body))

    expect(res.status).toBe(200)
    expect(cache.revalidateTag).toHaveBeenCalledWith('notion-recipes', {
      expire: 0
    })
  })

  it('answers the handshake with 200 and logs the token only while the secret is unset', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    const body = JSON.stringify({
      verification_token: 'secret_handshake_value'
    })

    delete process.env.NOTION_WEBHOOK_SECRET
    const first = await send(body)

    expect(first.status).toBe(200)
    expect(JSON.stringify(log.mock.calls)).toContain('secret_handshake_value')

    log.mockClear()
    process.env.NOTION_WEBHOOK_SECRET = secret
    const second = await send(body)

    expect(second.status).toBe(200)
    expect(log).not.toHaveBeenCalled()
    expect(cache.revalidateTag).not.toHaveBeenCalled()
  })

  it('answers a signed handshake while the secret is unset (Notion signs it with the token itself)', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    const body = JSON.stringify({
      verification_token: 'secret_handshake_value'
    })

    delete process.env.NOTION_WEBHOOK_SECRET
    const res = await send(body, await signed(body, 'secret_handshake_value'))

    expect(res.status).toBe(200)
    expect(JSON.stringify(log.mock.calls)).toContain('secret_handshake_value')
    expect(cache.revalidateTag).not.toHaveBeenCalled()
  })

  it('rejects a missing signature with 401', async () => {
    const res = await send(event(notionDataSources.cookbook))

    expect(res.status).toBe(401)
    expect(cache.revalidateTag).not.toHaveBeenCalled()
  })

  it('rejects a bad signature with 401', async () => {
    const body = event(notionDataSources.cookbook)
    const res = await send(body, await signed(body, 'someone-elses-token'))

    expect(res.status).toBe(401)
    expect(cache.revalidateTag).not.toHaveBeenCalled()
  })

  it('rejects a signature for a different body with 401', async () => {
    const headers = await signed(event(notionDataSources.cookbook))
    const res = await send(event(notionDataSources.portfolio), headers)

    expect(res.status).toBe(401)
  })

  it('fails closed with 503 when the secret is unset', async () => {
    const body = event(notionDataSources.cookbook)
    const headers = await signed(body)

    delete process.env.NOTION_WEBHOOK_SECRET
    const res = await send(body, headers)

    expect(res.status).toBe(503)
    expect(cache.revalidateTag).not.toHaveBeenCalled()
  })

  it('expires the mapped tag with { expire: 0 } for a valid event', async () => {
    const body = event(notionDataSources.portfolio)
    const res = await send(body, await signed(body))

    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(await res.json()).toEqual({ tags: ['notion-portfolio'] })
    expect(cache.revalidateTag).toHaveBeenCalledTimes(1)
    expect(cache.revalidateTag).toHaveBeenCalledWith('notion-portfolio', {
      expire: 0
    })
  })

  it('expires everything for an event it cannot place', async () => {
    const body = event('unknown-data-source')
    const res = await send(body, await signed(body))

    expect(await res.json()).toEqual({ tags: ['notion'] })
    expect(cache.revalidateTag).toHaveBeenCalledWith('notion', { expire: 0 })
  })

  it('treats a signed non-JSON body as an unplaced event, not an error', async () => {
    const body = 'not json'
    const res = await send(body, await signed(body))

    expect(res.status).toBe(200)
    expect(cache.revalidateTag).toHaveBeenCalledWith('notion', { expire: 0 })
  })
})
