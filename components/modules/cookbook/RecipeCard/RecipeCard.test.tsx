import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { RecipeCard } from './RecipeCard'

const base = {
  id: '1',
  slug: 'barbacoa',
  title: 'Barbacoa',
  overview: '',
  tags: [] as string[],
  searchText: 'Barbacoa'
}

describe('RecipeCard', () => {
  it('links the title to the recipe and shows nothing that is not set', () => {
    render(<RecipeCard item={base} />)

    expect(screen.getByRole('link', { name: 'Barbacoa' })).toHaveAttribute(
      'href',
      '/cookbook/barbacoa'
    )
    expect(
      screen.getByRole('heading', { level: 3, name: 'Barbacoa' })
    ).toBeVisible()
    expect(screen.queryByText(/Serves/)).not.toBeInTheDocument()
    expect(screen.queryByText(/min/)).not.toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('shows the overview, servings and total time when set', () => {
    render(
      <RecipeCard
        item={{
          ...base,
          overview: 'Slow and smoky.',
          servings: 6,
          totalMinutes: 90
        }}
      />
    )

    expect(screen.getByText('Slow and smoky.')).toBeVisible()
    expect(screen.getByText('Serves 6 · 90 min')).toBeVisible()
  })

  it('shows servings alone, or time alone', () => {
    const { rerender } = render(<RecipeCard item={{ ...base, servings: 2 }} />)
    expect(screen.getByText('Serves 2')).toBeVisible()

    rerender(<RecipeCard item={{ ...base, totalMinutes: 30 }} />)
    expect(screen.getByText('30 min')).toBeVisible()
  })

  it('shows at most three tags', () => {
    render(
      <RecipeCard
        item={{ ...base, tags: ['Dinner', 'Beef', 'Crock Pot', 'Mama Juby'] }}
      />
    )

    expect(screen.getByText('Dinner')).toBeVisible()
    expect(screen.getByText('Beef')).toBeVisible()
    expect(screen.getByText('Crock Pot')).toBeVisible()
    expect(screen.queryByText('Mama Juby')).not.toBeInTheDocument()
  })

  it('shows the emoji icon as a decorative tile only when the recipe has one', () => {
    const { rerender } = render(<RecipeCard item={{ ...base, icon: '🌮' }} />)

    const icon = screen.getByText('🌮')
    expect(icon).toBeVisible()
    expect(icon).toHaveAttribute('aria-hidden', 'true')
    // the link's name stays the title
    expect(screen.getByRole('link', { name: 'Barbacoa' })).toBeVisible()

    rerender(<RecipeCard item={base} />)
    expect(screen.queryByText('🌮')).not.toBeInTheDocument()
  })
})
