import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { LinkAnchor } from './LinkAnchor'

describe('LinkAnchor', () => {
  it('is a text link to its page', () => {
    render(<LinkAnchor href='/cookbook'>Full cookbook</LinkAnchor>)

    expect(screen.getByRole('link', { name: 'Full cookbook' })).toHaveAttribute(
      'href',
      '/cookbook'
    )
  })

  it('has no colour of its own by default, so it is the green link colour', () => {
    render(<LinkAnchor href='/cookbook'>Full cookbook</LinkAnchor>)

    expect(screen.getByRole('link').style.color).toBe('')
  })

  it.each([
    ['secondary', 'ember'],
    ['link', 'cyan']
  ] as const)('the %s tone is %s text', (tone, color) => {
    render(
      <LinkAnchor href='/x' tone={tone}>
        Go
      </LinkAnchor>
    )

    expect(screen.getByRole('link', { name: 'Go' }).style.color).toBe(
      `var(--mantine-color-${color}-text)`
    )
  })
})
