import assert from 'node:assert/strict'
import test from 'node:test'

import { mediaResponse } from './media-response.ts'

const png = new Uint8Array([137, 80, 78, 71, 1, 2, 3])
const host = 'https://prod-files-secure.s3.us-west-2.amazonaws.com'
const fresh = `${host}/bucket/pic.png?sig=1`

type Seen = { url: string; init?: RequestInit }

function fakeFetch(response: Response | (() => Promise<Response>)) {
  const seen: Seen[] = []
  const fetchImpl = async (url: string, init?: RequestInit) => {
    seen.push({ url, init })
    return typeof response === 'function' ? response() : response
  }
  return { fetchImpl: fetchImpl as never, seen }
}

const image = (headers: Record<string, string> = {}, body: BodyInit = png) =>
  new Response(body, { headers: { 'Content-Type': 'image/png', ...headers } })

test('serves the image bytes with their type and a short cache lifetime', async () => {
  const { fetchImpl, seen } = fakeFetch(image())

  const response = await mediaResponse({ url: fresh }, { fetchImpl })

  assert.equal(response.status, 200)
  assert.equal(response.headers.get('Content-Type'), 'image/png')
  assert.equal(response.headers.get('X-Content-Type-Options'), 'nosniff')
  assert.equal(
    response.headers.get('Cache-Control'),
    'public, max-age=300, s-maxage=300'
  )
  assert.equal(response.headers.get('Content-Disposition'), null)
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), png)
  assert.equal(seen[0]?.url, fresh)
})

test('never exposes the signed URL in the response', async () => {
  const { fetchImpl } = fakeFetch(image())

  const response = await mediaResponse(
    { url: `${host}/b/p.png?X-Amz-Signature=abc` },
    { fetchImpl }
  )

  assert.ok(![...response.headers.values()].join(' ').includes('X-Amz'))
})

test('files that are not safe images are downloaded and never typed as renderable', async () => {
  for (const type of ['text/html', 'image/svg+xml', 'application/pdf']) {
    const { fetchImpl } = fakeFetch(
      new Response('<script>1</script>', { headers: { 'Content-Type': type } })
    )

    const response = await mediaResponse({ url: fresh }, { fetchImpl })

    assert.match(
      response.headers.get('Content-Disposition') ?? '',
      /^attachment/
    )
    assert.equal(
      response.headers.get('Content-Type'),
      'application/octet-stream',
      type
    )
  }
})

test('nothing to serve is an empty 404 and costs no fetch', async () => {
  const { fetchImpl, seen } = fakeFetch(image())

  const response = await mediaResponse(undefined, { fetchImpl })

  assert.equal(response.status, 404)
  assert.equal(await response.text(), '')
  assert.equal(seen.length, 0)
})

test('only Notion file hosts over https are fetched', async () => {
  const { fetchImpl, seen } = fakeFetch(image())

  for (const url of [
    'http://prod-files-secure.s3.us-west-2.amazonaws.com/x',
    'https://files.example/x',
    'https://evil.example/prod-files-secure.s3.us-west-2.amazonaws.com/x',
    'https://prod-files-secure.s3.us-west-2.amazonaws.com.evil.example/x',
    'https://user@evil.example@prod-files-secure.s3.us-west-2.amazonaws.com/x',
    'https://169.254.169.254/latest/meta-data',
    'file:///etc/passwd',
    'nonsense'
  ]) {
    assert.equal((await mediaResponse({ url }, { fetchImpl })).status, 404, url)
  }
  assert.equal(seen.length, 0)
})

test('redirects are not followed: asks for manual handling and answers 502', async () => {
  const { fetchImpl, seen } = fakeFetch(
    new Response(null, {
      status: 302,
      headers: { Location: 'https://internal.example/secret' }
    })
  )

  const response = await mediaResponse({ url: fresh }, { fetchImpl })

  assert.equal(seen[0]?.init?.redirect, 'manual')
  assert.equal(response.status, 502)
  assert.equal(await response.text(), '')
})

test('a declared size over the cap is refused before reading', async () => {
  const { fetchImpl } = fakeFetch(image({ 'Content-Length': '1000' }))

  const response = await mediaResponse(
    { url: fresh },
    { fetchImpl, maxBytes: 100 }
  )

  assert.equal(response.status, 502)
})

test('a body that outgrows the cap while streaming is cut off', async () => {
  // No Content-Length, so only the streamed count can catch it.
  const { fetchImpl } = fakeFetch(image({}, new Uint8Array(500)))

  const response = await mediaResponse(
    { url: fresh },
    { fetchImpl, maxBytes: 100 }
  )

  assert.equal(response.status, 200)
  await assert.rejects(response.arrayBuffer())
})

test('a body within the cap passes untouched', async () => {
  const { fetchImpl } = fakeFetch(image({}, new Uint8Array(100)))

  const response = await mediaResponse(
    { url: fresh },
    { fetchImpl, maxBytes: 100 }
  )

  assert.equal((await response.arrayBuffer()).byteLength, 100)
})

test('a slow upstream times out with a 502 and is given an abort signal', async () => {
  const seen: Seen[] = []
  const fetchImpl = (url: string, init?: RequestInit) => {
    seen.push({ url, init })
    return new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () =>
        reject(new DOMException('aborted', 'TimeoutError'))
      )
    })
  }

  const response = await mediaResponse(
    { url: fresh },
    { fetchImpl: fetchImpl as never, timeoutMs: 20 }
  )

  assert.equal(response.status, 502)
  assert.ok(seen[0]?.init?.signal)
})

test('a failing upstream is a 502 that says nothing about the source', async () => {
  const { fetchImpl } = fakeFetch(new Response('denied', { status: 403 }))

  const response = await mediaResponse(
    { url: `${host}/b/expired?X-Amz-Signature=abc` },
    { fetchImpl }
  )

  assert.equal(response.status, 502)
  assert.equal(await response.text(), '')
})
