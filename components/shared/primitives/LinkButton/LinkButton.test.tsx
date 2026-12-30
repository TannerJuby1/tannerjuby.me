import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { LinkButton } from './LinkButton'

describe('LinkButton', () => {
  it('is a button-styled link to its page', () => {
    render(<LinkButton href='/resume'>View resume</LinkButton>)

    expect(screen.getByRole('link', { name: 'View resume' })).toHaveAttribute(
      'href',
      '/resume'
    )
  })

  it('is the filled green primary button by default', () => {
    render(<LinkButton href='/resume'>View resume</LinkButton>)

    const link = screen.getByRole('link', { name: 'View resume' })

    expect(link).not.toHaveAttribute('data-variant', 'outline')
  })

  it.each([
    ['secondary', 'ember'],
    ['link', 'cyan']
  ] as const)('the %s tone is an outline button in %s', (tone, color) => {
    render(
      <LinkButton href='/x' tone={tone}>
        Go
      </LinkButton>
    )

    const link = screen.getByRole('link', { name: 'Go' })

    expect(link).toHaveAttribute('data-variant', 'outline')
    expect(link.style.getPropertyValue('--button-color')).toBe(
      `var(--mantine-color-${color}-outline)`
    )
  })
})
