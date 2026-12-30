import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { LinkCard } from './LinkCard'

describe('LinkCard', () => {
  it('is a link to its page that holds its content', () => {
    render(<LinkCard href='/barbacoa'>Barbacoa</LinkCard>)

    expect(screen.getByRole('link', { name: 'Barbacoa' })).toHaveAttribute(
      'href',
      '/barbacoa'
    )
  })
})
