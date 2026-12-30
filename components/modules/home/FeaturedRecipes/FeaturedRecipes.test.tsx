import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { FeaturedRecipes } from './FeaturedRecipes'

const items = [
  {
    id: '1',
    slug: 'barbacoa',
    title: 'Barbacoa',
    overview: 'Slow and smoky.',
    types: ['Dinner'],
    tags: ['Beef']
  },
  {
    id: '2',
    slug: 'beef-roll',
    title: 'Beef Roll',
    overview: '',
    types: [],
    tags: []
  }
]

// A light-variant badge draws its fill and text from these Mantine variables;
// the theme's resolver gives them the visible dark-mode values.
function badgeColors(name: string) {
  const badge = screen.getByText(name).closest<HTMLElement>('[data-variant]')!

  return {
    variant: badge.dataset.variant,
    fill: badge.style.getPropertyValue('--badge-bg')
  }
}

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

  it('shows the type as a cyan chip and tags as green chips', () => {
    render(<FeaturedRecipes items={items} />)

    expect(badgeColors('Dinner')).toEqual({
      variant: 'light',
      fill: 'var(--mantine-color-cyan-light)'
    })
    expect(badgeColors('Beef')).toEqual({
      variant: 'light',
      fill: 'var(--mantine-color-mint-light)'
    })
  })

  it('shows each card with its topic emoji, or its cover photo', () => {
    const { container } = render(
      <FeaturedRecipes
        items={[
          { ...items[0]!, types: [], tags: ['Beef'] },
          { ...items[1]!, cover: '/media/page/2/sig' }
        ]}
      />
    )

    expect(screen.getByText('🥩')).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelectorAll('img')).toHaveLength(1)
  })
})
