import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Only next/cache and the secret env are faked.
const cache = vi.hoisted(() => ({
  revalidateTag: vi.fn<(tag: string, profile: { expire: number }) => void>()
}))

vi.mock('next/cache', () => cache)

import { POST } from './route'

const secret = 'revalidate_test_secret_not_real'

const call = (query = '', authorization?: string) =>
  POST(
    new Request(`http://localhost/api/revalidate${query}`, {
      method: 'POST',
      headers: authorization ? { authorization } : {}
    })
  )

beforeEach(() => {
  process.env.REVALIDATE_SECRET = secret
  cache.revalidateTag.mockReset()
})

afterEach(() => {
  delete process.env.REVALIDATE_SECRET
})

describe('POST /api/revalidate', () => {
  it('rejects a missing bearer with 401', async () => {
    const res = await call()

    expect(res.status).toBe(401)
    expect(cache.revalidateTag).not.toHaveBeenCalled()
  })

  it('rejects a wrong bearer, a wrong scheme and a secret in the query with 401', async () => {
    expect((await call('', 'Bearer wrong')).status).toBe(401)
    expect((await call('', `Basic ${secret}`)).status).toBe(401)
    expect((await call(`?secret=${secret}`)).status).toBe(401)
    expect(cache.revalidateTag).not.toHaveBeenCalled()
  })

  it('fails closed with 503 when the secret is unset', async () => {
    delete process.env.REVALIDATE_SECRET

    expect((await call('', 'Bearer ')).status).toBe(503)
    expect((await call('', 'Bearer undefined')).status).toBe(503)
    expect(cache.revalidateTag).not.toHaveBeenCalled()
  })

  it('expires everything with the right bearer', async () => {
    const res = await call('', `Bearer ${secret}`)

    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(await res.json()).toEqual({ tags: ['notion'] })
    expect(cache.revalidateTag).toHaveBeenCalledTimes(1)
    expect(cache.revalidateTag).toHaveBeenCalledWith('notion', { expire: 0 })
  })

  it.each([
    ['recipes', 'notion-recipes'],
    ['portfolio', 'notion-portfolio'],
    ['resume', 'notion-resume'],
    ['site', 'notion-site']
  ])('expires only %s when named', async (name, tag) => {
    const res = await call(`?tag=${name}`, `Bearer ${secret}`)

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ tags: [tag] })
    expect(cache.revalidateTag).toHaveBeenCalledTimes(1)
    expect(cache.revalidateTag).toHaveBeenCalledWith(tag, { expire: 0 })
  })

  it('rejects an unknown tag with 400 and revalidates nothing', async () => {
    const res = await call('?tag=everything', `Bearer ${secret}`)

    expect(res.status).toBe(400)
    expect(cache.revalidateTag).not.toHaveBeenCalled()
  })
})
