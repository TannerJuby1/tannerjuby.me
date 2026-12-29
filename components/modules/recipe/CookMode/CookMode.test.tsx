import { act } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { render, screen, userEvent } from '../../../../test-utils/render'
import { CookMode } from './CookMode'

// Stand-ins for the browser's Screen Wake Lock API and tab visibility.
function installWakeLock(request: () => Promise<unknown>) {
  Object.defineProperty(navigator, 'wakeLock', {
    configurable: true,
    value: { request }
  })
  Object.defineProperty(window, 'isSecureContext', {
    configurable: true,
    value: true
  })
}

function makeSentinel() {
  const listeners: Array<() => void> = []

  return {
    addEventListener: (_type: string, listener: () => void) => {
      listeners.push(listener)
    },
    release: vi.fn<() => Promise<void>>(async () => {}),
    drop: () => {
      for (const listener of listeners) listener()
    }
  }
}

function setVisibility(state: 'visible' | 'hidden') {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    value: state
  })
  document.dispatchEvent(new Event('visibilitychange'))
}

describe('CookMode', () => {
  beforeEach(() => {
    setVisibility('visible')
  })

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'wakeLock')
  })

  it('keeps the screen awake while on and says so', async () => {
    const sentinel = makeSentinel()
    const request = vi.fn<() => Promise<unknown>>(async () => sentinel)
    installWakeLock(request)
    render(<CookMode />)

    await userEvent.click(screen.getByRole('switch', { name: 'Cook mode' }))

    expect(request).toHaveBeenCalledWith('screen')
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Screen will stay awake'
    )
    expect(screen.getByRole('switch', { name: 'Cook mode' })).toBeChecked()
  })

  it('releases the lock and clears the message when turned off', async () => {
    const sentinel = makeSentinel()
    installWakeLock(async () => sentinel)
    render(<CookMode />)
    await userEvent.click(screen.getByRole('switch', { name: 'Cook mode' }))
    await screen.findByText('Screen will stay awake')

    await userEvent.click(screen.getByRole('switch', { name: 'Cook mode' }))

    expect(sentinel.release).toHaveBeenCalled()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    expect(screen.getByRole('switch', { name: 'Cook mode' })).not.toBeChecked()
  })

  it('takes the lock again when the tab comes back', async () => {
    const first = makeSentinel()
    const second = makeSentinel()
    const request = vi
      .fn<() => Promise<unknown>>()
      .mockResolvedValueOnce(first)
      .mockResolvedValueOnce(second)
    installWakeLock(request)
    render(<CookMode />)
    await userEvent.click(screen.getByRole('switch', { name: 'Cook mode' }))
    await screen.findByText('Screen will stay awake')

    act(() => {
      setVisibility('hidden')
      first.drop()
    })
    expect(await screen.findByRole('status')).toHaveTextContent(
      'when you come back to this tab'
    )

    act(() => setVisibility('visible'))

    expect(await screen.findByText('Screen will stay awake')).toBeVisible()
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('says it could not keep the screen awake when the request is refused', async () => {
    installWakeLock(async () => {
      throw new Error('NotAllowedError')
    })
    render(<CookMode />)

    await userEvent.click(screen.getByRole('switch', { name: 'Cook mode' }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      "Couldn't keep the screen awake"
    )
  })

  it('is disabled with the reason when the browser has no wake lock', async () => {
    Reflect.deleteProperty(navigator, 'wakeLock')
    render(<CookMode />)

    expect(await screen.findByRole('status')).toHaveTextContent(
      "Cook mode isn't available in this browser or on this connection"
    )
    expect(screen.getByRole('switch', { name: 'Cook mode' })).toBeDisabled()
  })

  it('is disabled on a page that is not a secure context', async () => {
    installWakeLock(async () => makeSentinel())
    Object.defineProperty(window, 'isSecureContext', {
      configurable: true,
      value: false
    })
    render(<CookMode />)

    expect(await screen.findByRole('status')).toHaveTextContent(
      "Cook mode isn't available"
    )
    expect(screen.getByRole('switch', { name: 'Cook mode' })).toBeDisabled()
  })

  it('releases the lock when the page goes away', async () => {
    const sentinel = makeSentinel()
    installWakeLock(async () => sentinel)
    const { unmount } = render(<CookMode />)
    await userEvent.click(screen.getByRole('switch', { name: 'Cook mode' }))
    await screen.findByText('Screen will stay awake')

    unmount()

    expect(sentinel.release).toHaveBeenCalled()
  })
})
