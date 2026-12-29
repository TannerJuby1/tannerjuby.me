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
})
