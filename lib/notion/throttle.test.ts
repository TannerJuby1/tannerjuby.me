import assert from 'node:assert/strict'
import test from 'node:test'

import { createThrottledFetch } from './throttle.ts'

// A fake clock: sleep(ms) advances time instantly, so tests never wait.
function fakeClock(start = 1000) {
  const clock = { time: start }
  const timers: { target: number; resolve: () => void }[] = []
  const pump = () => {
    const next = timers.shift()
    if (!next) return
    clock.time = Math.max(clock.time, next.target)
    next.resolve()
    if (timers.length > 0) setImmediate(pump)
  }
  return {
    clock,
    now: () => clock.time,
    // Sleepers wake earliest first, one per turn, at their own absolute time.
    sleep: (ms: number) =>
      new Promise<void>((resolve) => {
        timers.push({ target: clock.time + ms, resolve })
        timers.sort((a, b) => a.target - b.target)
        if (timers.length === 1) setImmediate(pump)
      })
  }
}

function recordingFetch(
  clock: { time: number },
  fail: (call: number) => boolean = () => false
) {
  const starts: number[] = []
  const fetch = async (input: unknown) => {
    starts.push(clock.time)
    if (fail(starts.length)) throw new Error('network down')
    return new Response(String(input), { status: 200 })
  }
  return { starts, fetch: fetch as unknown as typeof globalThis.fetch }
}

test('concurrent calls start one interval apart, in order', async () => {
  const { clock, now, sleep } = fakeClock(0)
  const { starts, fetch } = recordingFetch(clock)
  const throttled = createThrottledFetch({
    fetch,
    minIntervalMs: 350,
    now,
    sleep
  })
  const order: string[] = []
  await Promise.all(
    ['a', 'b', 'c', 'd'].map(async (name) => {
      await throttled(name)
      order.push(name)
    })
  )
  assert.deepEqual(starts, [0, 350, 700, 1050])
  assert.deepEqual(order, ['a', 'b', 'c', 'd'])
})

test('a call after a long idle gap starts immediately', async () => {
  const { clock, now, sleep } = fakeClock(0)
  const { starts, fetch } = recordingFetch(clock)
  const throttled = createThrottledFetch({
    fetch,
    minIntervalMs: 350,
    now,
    sleep
  })
  await throttled('a')
  clock.time = 10_000
  await throttled('b')
  await throttled('c')
  assert.deepEqual(starts, [0, 10_000, 10_350])
})

test('a failing request rejects only its caller and does not block the next', async () => {
  const { clock, now, sleep } = fakeClock(0)
  const { starts, fetch } = recordingFetch(clock, (call) => call === 2)
  const throttled = createThrottledFetch({
    fetch,
    minIntervalMs: 350,
    now,
    sleep
  })
  const results = await Promise.allSettled([
    throttled('a'),
    throttled('b'),
    throttled('c')
  ])
  assert.deepEqual(
    results.map((r) => r.status),
    ['fulfilled', 'rejected', 'fulfilled']
  )
  assert.deepEqual(starts, [0, 350, 700])
})

test('returns the underlying response untouched', async () => {
  const { clock, now, sleep } = fakeClock(0)
  const response = new Response('body', { status: 201 })
  const fetch = (async () => response) as unknown as typeof globalThis.fetch
  const throttled = createThrottledFetch({ fetch, now, sleep })
  assert.equal(await throttled('x'), response)
  assert.equal(clock.time, 0)
})

test('defaults to 750 ms between starts', async () => {
  const { clock, now, sleep } = fakeClock(0)
  const { starts, fetch } = recordingFetch(clock)
  const throttled = createThrottledFetch({ fetch, now, sleep })
  await Promise.all([throttled('a'), throttled('b')])
  assert.deepEqual(starts, [0, 750])
})
