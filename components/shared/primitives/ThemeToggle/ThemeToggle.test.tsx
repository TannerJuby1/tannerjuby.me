import { afterEach, describe, expect, it } from 'vitest'

import { render, screen, userEvent } from '../../../../test-utils/render'
import { ThemeToggle } from './ThemeToggle'

afterEach(() => window.localStorage.clear())

describe('ThemeToggle', () => {
  it('switches between the light and dark scheme', async () => {
    window.localStorage.setItem('theme', 'light')
    render(<ThemeToggle />)

    const toggle = screen.getByRole('button', { name: 'Toggle color theme' })

    await userEvent.click(toggle)

    expect(document.documentElement).toHaveAttribute(
      'data-mantine-color-scheme',
      'dark'
    )

    await userEvent.click(toggle)

    expect(document.documentElement).toHaveAttribute(
      'data-mantine-color-scheme',
      'light'
    )
  })

  // The server renders without knowing the stored scheme, so the button's
  // markup must not depend on it, or React reports a hydration mismatch.
  it('renders the same button whichever scheme is stored', () => {
    const markup = (stored: 'light' | 'dark') => {
      window.localStorage.setItem('theme', stored)
      const { container, unmount } = render(<ThemeToggle />)
      const button = container.querySelector('button')!.outerHTML

      unmount()
      return button
    }

    const light = markup('light')
    const dark = markup('dark')

    expect(light).toBe(dark)
    expect(screen.queryByRole('button')).toBeNull()
    expect(light).toContain('aria-label="Toggle color theme"')
    expect(light).not.toMatch(/aria-pressed|Switch to/)
  })
})
