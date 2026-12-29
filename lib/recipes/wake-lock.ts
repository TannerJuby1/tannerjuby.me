// Keeps the screen awake while cooking, with the browser quirks handled in one
// place: the lock only exists on secure pages, the browser drops it when the
// tab is hidden, and a request can be refused (low battery, denied).
export type WakeLockState = 'off' | 'unsupported' | 'on' | 'waiting' | 'error'

export interface WakeLockSentinelLike {
  release(): Promise<void>
  addEventListener(type: 'release', listener: () => void): void
}

export interface WakeLockNavigatorLike {
  wakeLock?: { request(type: 'screen'): Promise<WakeLockSentinelLike> }
}

export interface VisibilitySource {
  readonly visibilityState: string
  addEventListener(type: 'visibilitychange', listener: () => void): void
  removeEventListener(type: 'visibilitychange', listener: () => void): void
}

export interface WakeLock {
  readonly state: WakeLockState
  enable(): Promise<void>
  disable(): Promise<void>
  // releases the lock and stops listening; the controller is done afterwards
  destroy(): void
}

interface WakeLockOptions {
  navigator: WakeLockNavigatorLike | undefined
  visibility: VisibilitySource | undefined
  isSecureContext: boolean
  onChange: (state: WakeLockState) => void
}

export function createWakeLock({
  navigator,
  visibility,
  isSecureContext,
  onChange
}: WakeLockOptions): WakeLock {
  const api = isSecureContext ? navigator?.wakeLock : undefined
  let state: WakeLockState = api ? 'off' : 'unsupported'
  let wanted = false
  let destroyed = false
  let acquiring = false
  let sentinel: WakeLockSentinelLike | undefined

  const set = (next: WakeLockState) => {
    if (destroyed || state === next) return
    state = next
    onChange(next)
  }

  const isHidden = () => visibility?.visibilityState === 'hidden'

  async function acquire() {
    if (!api || acquiring || sentinel) return
    acquiring = true

    try {
      const next = await api.request('screen')

      if (!wanted || destroyed) {
        await next.release()
        return
      }

      sentinel = next
      next.addEventListener('release', () => {
        if (sentinel !== next) return
        sentinel = undefined
        if (wanted) set(isHidden() ? 'waiting' : 'error')
      })
      set('on')
    } catch {
      if (wanted) set('error')
    } finally {
      acquiring = false
    }
  }

  const onVisibility = () => {
    if (!wanted) return
    if (isHidden()) {
      set('waiting')
    } else if (!sentinel) {
      void acquire()
    }
  }

  visibility?.addEventListener('visibilitychange', onVisibility)

  async function release() {
    const held = sentinel
    sentinel = undefined
    await held?.release()
  }

  return {
    get state() {
      return state
    },
    async enable() {
      if (!api || destroyed) return
      wanted = true
      if (isHidden()) {
        set('waiting')
        return
      }
      await acquire()
    },
    async disable() {
      wanted = false
      await release()
      if (api) set('off')
    },
    destroy() {
      wanted = false
      void release()
      visibility?.removeEventListener('visibilitychange', onVisibility)
      destroyed = true
    }
  }
}
