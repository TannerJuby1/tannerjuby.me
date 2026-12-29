import { describe, expect, it } from 'vitest'

import { render, screen, userEvent } from '../../../../test-utils/render'
import { ThemeToggle } from './ThemeToggle'

describe('ThemeToggle', () => {
  it('switches between the light and dark scheme', async () => {
    window.localStorage.setItem('theme', 'light')
    render(<ThemeToggle />)

    await userEvent.click(
      screen.getByRole('button', { name: 'Switch to dark theme' })
    )

    expect(document.documentElement).toHaveAttribute(
      'data-mantine-color-scheme',
      'dark'
    )

    await userEvent.click(
      screen.getByRole('button', { name: 'Switch to light theme' })
    )

    expect(document.documentElement).toHaveAttribute(
      'data-mantine-color-scheme',
      'light'
    )
  })
})
