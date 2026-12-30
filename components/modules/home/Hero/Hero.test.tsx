import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { Hero } from './Hero'

const base = {
  headline: 'Software engineer. Adventure enthusiast.',
  subheadline: 'I build useful things.',
  location: 'Phoenix, AZ',
  currently: 'Building a cookbook',
  images: []
}

describe('Hero', () => {
  it('shows the headline as the page heading with the other details', () => {
    render(<Hero {...base} />)

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Software engineer. Adventure enthusiast.'
      })
    ).toBeVisible()
    expect(screen.getByText('I build useful things.')).toBeVisible()
    expect(screen.getByText('Phoenix, AZ')).toBeVisible()
    expect(screen.getByText('Building a cookbook')).toBeVisible()
  })

  it('omits location, currently and the subheadline when they are empty', () => {
    render(<Hero {...base} subheadline='' location='' currently='' />)

    expect(screen.getByRole('heading', { level: 1 })).toBeVisible()
    expect(screen.queryByText(/Phoenix/)).not.toBeInTheDocument()
    expect(screen.queryByText(/Currently/i)).not.toBeInTheDocument()
    expect(screen.queryByText('I build useful things.')).not.toBeInTheDocument()
  })

  it('shows initials when there is no avatar and the portrait when there is one', () => {
    const { unmount } = render(<Hero {...base} />)

    expect(screen.getByText('TJ')).toBeVisible()
    expect(
      screen.queryByRole('img', { name: 'Portrait' })
    ).not.toBeInTheDocument()
    unmount()

    render(<Hero {...base} avatar={{ src: '/me.jpg', alt: 'Portrait' }} />)

    expect(screen.getByRole('img', { name: 'Portrait' })).toBeVisible()
  })
})
