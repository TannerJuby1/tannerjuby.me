import assert from 'node:assert/strict'
import { test } from 'node:test'

import { checkAll, checkPath, type FetchLike } from './check.ts'
import { parseBase } from './cli.ts'
import { classify, loadPaths, mergePaths } from './paths.ts'

const base = 'https://example.test'

function respond(status: number, body = 'x', location?: string) {
  return new Response(body, {
    status,
    headers: location ? { location } : {}
  })
}

function fakeFetch(routes: Record<string, () => Response>): FetchLike {
  return async (url) => {
    const route = routes[new URL(url).pathname]
    if (!route) return respond(404)
    return route()
  }
}

test('loads 63 distinct paths, each starting with a slash', async () => {
  const paths = await loadPaths()
  assert.equal(paths.length, 63)
  assert.equal(new Set(paths).size, 63)
  assert.ok(paths.every((p) => p.startsWith('/')))
  assert.ok(paths.includes('/mashed-cauliflower'))
  assert.ok(paths.includes('/asu-analytics-portal'))
})

test('mergePaths trims, drops blanks, dedupes and rejects a path without a slash', () => {
  assert.deepEqual(mergePaths([' /a \n\n/b\n', '/b\n/c']), ['/a', '/b', '/c'])
  assert.throws(() => mergePaths(['/a\nb']))
})

test('classify passes 200 and a permanent redirect to a 200', () => {
  assert.equal(classify({ status: 200, bodySize: 5 }).pass, true)
  for (const status of [301, 308]) {
    assert.equal(
      classify({ status, target: '/x', targetStatus: 200, bodySize: 5 }).pass,
      true
    )
  }
})

test('classify fails 404, 500, temporary redirects, empty body, bad target, error', () => {
  for (const status of [404, 500]) {
    assert.equal(classify({ status, bodySize: 5 }).pass, false)
  }
  for (const status of [302, 307]) {
    assert.equal(
      classify({ status, target: '/x', targetStatus: 200, bodySize: 5 }).pass,
      false
    )
  }
  assert.equal(classify({ status: 200, bodySize: 0 }).pass, false)
  assert.equal(
    classify({ status: 301, target: '/x', targetStatus: 404, bodySize: 0 })
      .pass,
    false
  )
  assert.equal(
    classify({ status: 301, target: '/x', targetStatus: 301, bodySize: 0 })
      .pass,
    false
  )
  assert.equal(classify({ bodySize: 0, error: 'timeout' }).pass, false)
})

test('checkPath records a 200 with its body size', async () => {
  const obs = await checkPath(
    base,
    '/a',
    fakeFetch({ '/a': () => respond(200, 'hello') })
  )
  assert.deepEqual(obs, { path: '/a', status: 200, bodySize: 5 })
})

test('checkPath follows one permanent redirect on the same host', async () => {
  const obs = await checkPath(
    base,
    '/a',
    fakeFetch({
      '/a': () => respond(301, '', '/b'),
      '/b': () => respond(200, 'hello')
    })
  )
  assert.equal(obs.status, 301)
  assert.equal(obs.target, '/b')
  assert.equal(obs.targetStatus, 200)
  assert.equal(obs.bodySize, 5)
  assert.equal(classify(obs).pass, true)
})

test('a redirect loop fails and does not follow forever', async () => {
  let calls = 0
  const obs = await checkPath(base, '/a', async (url) => {
    calls++
    const next = new URL(url).pathname === '/a' ? '/b' : '/a'
    return respond(301, '', next)
  })
  assert.equal(calls, 2)
  assert.equal(classify(obs).pass, false)
})

test('a redirect to another host fails without fetching it', async () => {
  const seen: string[] = []
  const obs = await checkPath(base, '/a', async (url) => {
    seen.push(url)
    return respond(301, '', 'https://evil.test/a')
  })
  assert.deepEqual(seen, ['https://example.test/a'])
  assert.equal(classify(obs).pass, false)
})

test('a redirect without a Location fails', async () => {
  const obs = await checkPath(
    base,
    '/a',
    fakeFetch({ '/a': () => respond(301) })
  )
  assert.equal(classify(obs).pass, false)
})

test('an empty 200 body fails', async () => {
  const obs = await checkPath(
    base,
    '/a',
    fakeFetch({ '/a': () => respond(200, '') })
  )
  assert.equal(classify(obs).pass, false)
})

test('a timeout or network error fails and is not retried', async () => {
  let calls = 0
  const obs = await checkPath(base, '/a', async (_url, init) => {
    calls++
    assert.ok(init.signal instanceof AbortSignal)
    assert.equal(init.redirect, 'manual')
    throw new DOMException('timed out', 'TimeoutError')
  })
  assert.equal(calls, 1)
  assert.equal(classify(obs).pass, false)
  assert.match(obs.error ?? '', /timeout/i)
})

test('checkAll never runs more than 4 requests at once and keeps path order', async () => {
  const paths = Array.from({ length: 20 }, (_, i) => `/p${i}`)
  let active = 0
  let peak = 0
  const results = await checkAll(base, paths, async () => {
    active++
    peak = Math.max(peak, active)
    await new Promise((resolve) => setTimeout(resolve, 5))
    active--
    return respond(200)
  })
  assert.equal(peak, 4)
  assert.deepEqual(
    results.map((r) => r.path),
    paths
  )
})

test('parseBase accepts https and localhost http only', () => {
  assert.equal(parseBase('https://example.test'), 'https://example.test')
  assert.equal(parseBase('http://localhost:3000'), 'http://localhost:3000')
  for (const bad of [
    'http://example.test',
    'ftp://example.test',
    'example.test',
    'http://localhost.evil.test',
    'https://user:pw@example.test',
    ''
  ]) {
    assert.throws(() => parseBase(bad), undefined, bad)
  }
})

test('a second redirect, to another host or to a same-host path, fails and is never followed', async () => {
  for (const second of ['https://evil.test/x', '/c']) {
    const seen: string[] = []
    const obs = await checkPath(base, '/a', async (url) => {
      seen.push(url)
      const { pathname } = new URL(url)
      return pathname === '/a'
        ? respond(301, '', '/b')
        : respond(301, '', second)
    })
    assert.deepEqual(seen, ['https://example.test/a', 'https://example.test/b'])
    assert.equal(obs.targetStatus, 301)
    assert.equal(classify(obs).pass, false, second)
  }
})
