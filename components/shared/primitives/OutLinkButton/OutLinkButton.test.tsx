import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { OutLinkButton } from './OutLinkButton'

describe('OutLinkButton', () => {
  it('is the bordered orange button, opening in a new tab without the opener', () => {
    render(
      <OutLinkButton href='https://example.com/x'>Open project ↗</OutLinkButton>
    )

    const link = screen.getByRole('link', { name: 'Open project ↗' })

    expect(link).toHaveAttribute('href', 'https://example.com/x')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(link).toHaveAttribute('data-variant', 'outline')
    expect(link.style.getPropertyValue('--button-color')).toBe(
      'var(--mantine-color-ember-outline)'
    )
  })
})
