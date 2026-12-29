import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { FeaturedRecipes } from './FeaturedRecipes'

const items = [
  {
    id: '1',
    slug: 'barbacoa',
    title: 'Barbacoa',
    overview: 'Slow and smoky.',
    tags: ['Beef']
  },
  { id: '2', slug: 'beef-roll', title: 'Beef Roll', overview: '', tags: [] }
]

describe('FeaturedRecipes', () => {
  it('links each recipe to its page and links to the cookbook', () => {
    render(<FeaturedRecipes items={items} />)

    expect(
      screen.getByRole('heading', { level: 2, name: 'From the cookbook' })
    ).toBeVisible()
    expect(screen.getByRole('link', { name: /Barbacoa/ })).toHaveAttribute(
      'href',
      '/cookbook/barbacoa'
    )
    expect(screen.getByRole('link', { name: /Beef Roll/ })).toHaveAttribute(
      'href',
      '/cookbook/beef-roll'
    )
    expect(screen.getByRole('link', { name: /Full cookbook/ })).toHaveAttribute(
      'href',
      '/cookbook'
    )
    expect(screen.getByText('Slow and smoky.')).toBeVisible()
  })

  it('renders nothing when no recipe is featured', () => {
    render(<FeaturedRecipes items={[]} />)

    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
  })
})
