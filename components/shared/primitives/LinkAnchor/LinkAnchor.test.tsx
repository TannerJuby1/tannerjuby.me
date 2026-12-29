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
})
