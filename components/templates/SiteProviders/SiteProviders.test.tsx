import { useMantineColorScheme } from '@mantine/core'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { SiteProviders } from './SiteProviders'

const fonts = { fontFamily: 'Test Sans', monoFontFamily: 'Test Mono' }
const originalMatchMedia = window.matchMedia

function setOsScheme(scheme: 'dark' | 'light') {
  window.matchMedia = ((query: string) => ({
    matches: query.includes('dark') && scheme === 'dark',
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {}
  })) as unknown as typeof window.matchMedia
}

function renderSite(children: React.ReactNode = 'x') {
  return render(<SiteProviders {...fonts}>{children}</SiteProviders>)
}

function Switcher() {
  const { setColorScheme } = useMantineColorScheme()

  return (
    <>
      <button onClick={() => setColorScheme('light')}>Light</button>
      <button onClick={() => setColorScheme('auto')}>Auto</button>
    </>
  )
}

const scheme = () =>
  document.documentElement.getAttribute('data-mantine-color-scheme')

describe('SiteProviders shares the theme preference with the legacy pages', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    window.localStorage.clear()
    window.matchMedia = originalMatchMedia
    document.documentElement.removeAttribute('data-mantine-color-scheme')
  })

  it('follows the operating system when nothing is saved', () => {
    setOsScheme('dark')
    renderSite()

    expect(scheme()).toBe('dark')
  })

  it('uses a light or dark choice saved under "theme"', () => {
    setOsScheme('dark')
    window.localStorage.setItem('theme', 'light')
    renderSite()

    expect(scheme()).toBe('light')
  })

  it('uses a saved dark choice even when the operating system is light', () => {
    setOsScheme('light')
    window.localStorage.setItem('theme', 'dark')
    renderSite()

    expect(scheme()).toBe('dark')
  })

  it('falls back to the operating system when storage is blocked', () => {
    setOsScheme('dark')
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    renderSite()

    expect(scheme()).toBe('dark')
  })

  it('reads the legacy value "system" as follow-the-OS', () => {
    window.localStorage.setItem('theme', 'system')
    setOsScheme('light')
    renderSite()

    expect(scheme()).toBe('light')
  })

  it('saves choices in the legacy format: light as "light", follow-the-OS as "system"', async () => {
    const user = userEvent.setup()
    renderSite(<Switcher />)

    await user.click(screen.getByRole('button', { name: 'Light' }))
    expect(window.localStorage.getItem('theme')).toBe('light')

    await user.click(screen.getByRole('button', { name: 'Auto' }))
    expect(window.localStorage.getItem('theme')).toBe('system')
  })
})
