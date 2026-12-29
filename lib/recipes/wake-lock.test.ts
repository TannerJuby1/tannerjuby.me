import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  createWakeLock,
  type WakeLockSentinelLike,
  type WakeLockState
} from './wake-lock.ts'

class FakeSentinel implements WakeLockSentinelLike {
  released = false
  private listeners: Array<() => void> = []

  addEventListener(_type: 'release', listener: () => void) {
    this.listeners.push(listener)
  }

  async release() {
    this.drop()
  }

  // What the browser does when the tab is hidden.
  drop() {
    if (this.released) return
    this.released = true
    for (const listener of this.listeners) listener()
  }
}

function setup({
  supported = true,
  secure = true,
  state = 'visible'
}: { supported?: boolean; secure?: boolean; state?: string } = {}) {
  const sentinels: FakeSentinel[] = []
  const requests: string[] = []
  let rejectWith: Error | undefined
  const nav = {
    wakeLock: supported
      ? {
          async request(type: 'screen') {
            requests.push(type)
            if (rejectWith) throw rejectWith
            const sentinel = new FakeSentinel()
            sentinels.push(sentinel)
            return sentinel
          }
        }
      : undefined
  }

  const visibilityListeners = new Set<() => void>()
  const visibility = {
    visibilityState: state,
    addEventListener(_type: 'visibilitychange', listener: () => void) {
      visibilityListeners.add(listener)
    },
    removeEventListener(_type: 'visibilitychange', listener: () => void) {
      visibilityListeners.delete(listener)
    }
  }
  const changes: WakeLockState[] = []
  const lock = createWakeLock({
    navigator: nav,
    visibility,
    isSecureContext: secure,
    onChange: (next) => changes.push(next)
  })

  return {
    lock,
    sentinels,
    requests,
    changes,
    listenerCount: () => visibilityListeners.size,
    rejectNext: (error: Error) => {
      rejectWith = error
    },
    allowRequests: () => {
      rejectWith = undefined
    },
    setVisibility: (next: 'visible' | 'hidden') => {
      visibility.visibilityState = next
      for (const listener of visibilityListeners) listener()
    }
  }
}

test('starts off when the browser supports it', () => {
  assert.equal(setup().lock.state, 'off')
})

test('enable requests a screen lock and reports on', async () => {
  const { lock, requests, changes } = setup()

  await lock.enable()

  assert.deepEqual(requests, ['screen'])
  assert.equal(lock.state, 'on')
  assert.deepEqual(changes, ['on'])
})

test('without the API the state is unsupported and enable does nothing', async () => {
  const { lock, requests } = setup({ supported: false })

  assert.equal(lock.state, 'unsupported')
  await lock.enable()
  assert.equal(lock.state, 'unsupported')
  assert.deepEqual(requests, [])
})

test('a page that is not a secure context is unsupported even with the API', async () => {
  const { lock, requests } = setup({ secure: false })

  assert.equal(lock.state, 'unsupported')
  await lock.enable()
  assert.deepEqual(requests, [])
})

test('a missing navigator is unsupported', () => {
  const lock = createWakeLock({
    navigator: undefined,
    visibility: undefined,
    isSecureContext: true,
    onChange: () => {}
  })

  assert.equal(lock.state, 'unsupported')
})

test('a rejected request gives the error state, not a silent failure', async () => {
  const { lock, rejectNext, changes } = setup()
  rejectNext(new Error('NotAllowedError'))

  await lock.enable()

  assert.equal(lock.state, 'error')
  assert.deepEqual(changes, ['error'])
})

test('after an error, enabling again can succeed', async () => {
  const { lock, rejectNext, allowRequests } = setup()
  rejectNext(new Error('low battery'))
  await lock.enable()
  allowRequests()

  await lock.enable()

  assert.equal(lock.state, 'on')
})

test('hiding the tab waits, and showing it again re-acquires the lock', async () => {
  const { lock, sentinels, requests, setVisibility } = setup()
  await lock.enable()

  setVisibility('hidden')
  sentinels[0]?.drop()
  assert.equal(lock.state, 'waiting')

  setVisibility('visible')
  await Promise.resolve()
  await Promise.resolve()

  assert.equal(lock.state, 'on')
  assert.equal(requests.length, 2)
  assert.equal(sentinels[1]?.released, false)
})

test('the browser releasing the lock before the visibility event still waits', async () => {
  const { lock, sentinels, setVisibility } = setup()
  await lock.enable()

  sentinels[0]?.drop()
  setVisibility('hidden')

  assert.equal(lock.state, 'waiting')
})

test('enabling in a hidden tab waits and acquires when it becomes visible', async () => {
  const { lock, requests, setVisibility } = setup({ state: 'hidden' })

  await lock.enable()
  assert.equal(lock.state, 'waiting')
  assert.deepEqual(requests, [])

  setVisibility('visible')
  await Promise.resolve()
  await Promise.resolve()

  assert.equal(lock.state, 'on')
})

test('a lock the browser dropped while the tab stays visible is an error', async () => {
  const { lock, sentinels } = setup()
  await lock.enable()

  sentinels[0]?.drop()

  assert.equal(lock.state, 'error')
})

test('disable releases the lock and goes off', async () => {
  const { lock, sentinels } = setup()
  await lock.enable()

  await lock.disable()

  assert.equal(sentinels[0]?.released, true)
  assert.equal(lock.state, 'off')
})

test('after disable, becoming visible does not re-acquire', async () => {
  const { lock, requests, setVisibility } = setup()
  await lock.enable()
  await lock.disable()

  setVisibility('hidden')
  setVisibility('visible')
  await Promise.resolve()

  assert.equal(requests.length, 1)
  assert.equal(lock.state, 'off')
})

test('disable while a request is in flight releases the lock that arrives', async () => {
  const { lock, sentinels } = setup()

  const pending = lock.enable()
  await lock.disable()
  await pending

  assert.equal(lock.state, 'off')
  assert.equal(sentinels[0]?.released, true)
})

test('destroy releases the lock and stops listening to visibility', async () => {
  const { lock, sentinels, listenerCount, requests, setVisibility } = setup()
  await lock.enable()
  assert.equal(listenerCount(), 1)

  lock.destroy()

  assert.equal(sentinels[0]?.released, true)
  assert.equal(listenerCount(), 0)
  setVisibility('hidden')
  setVisibility('visible')
  await Promise.resolve()
  assert.equal(requests.length, 1)
})

test('a destroyed lock stays quiet: no state change is reported afterwards', async () => {
  const { lock, changes } = setup()
  await lock.enable()
  const before = changes.length

  lock.destroy()
  await lock.enable()

  assert.equal(changes.length, before)
})
