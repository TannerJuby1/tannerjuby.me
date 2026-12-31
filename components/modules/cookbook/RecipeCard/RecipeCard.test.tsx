import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { RecipeCard } from './RecipeCard'

const base = {
  id: '1',
  slug: 'barbacoa',
  title: 'Barbacoa',
  overview: '',
  types: [] as string[],
  tags: [] as string[],
  author: '',
  searchText: 'Barbacoa'
}

// A light-variant badge draws its fill and text from these Mantine variables;
// the theme's resolver gives them the visible dark-mode values.
function badgeColors(name: string) {
  const badge = screen.getByText(name).closest<HTMLElement>('[data-variant]')!

  return {
    variant: badge.dataset.variant,
    fill: badge.style.getPropertyValue('--badge-bg')
  }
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

  it('shows "From <author>" between the title and the overview, only when there is an author', () => {
    const { rerender } = render(
      <RecipeCard
        item={{ ...base, overview: 'Slow and smoky.', author: 'Tracie Juby' }}
      />
    )

    const from = screen.getByText('From Tracie Juby')
    expect(from).toBeVisible()
    const title = screen.getByRole('heading', { level: 3 })
    const overview = screen.getByText('Slow and smoky.')
    expect(
      title.compareDocumentPosition(from) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    expect(
      from.compareDocumentPosition(overview) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()

    rerender(<RecipeCard item={{ ...base, overview: 'Slow and smoky.' }} />)
    expect(screen.queryByText(/From /)).not.toBeInTheDocument()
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

  it('shows at most three chips in all, types before tags', () => {
    render(
      <RecipeCard
        item={{
          ...base,
          types: ['Dinner'],
          tags: ['Beef', 'Crock Pot', 'Mama Juby']
        }}
      />
    )

    expect(screen.getByText('Dinner')).toBeVisible()
    expect(screen.getByText('Beef')).toBeVisible()
    expect(screen.getByText('Crock Pot')).toBeVisible()
    expect(screen.queryByText('Mama Juby')).not.toBeInTheDocument()
  })

  it('fills the three chips with types when there are that many', () => {
    render(
      <RecipeCard
        item={{ ...base, types: ['Dinner', 'Side', 'Soup'], tags: ['Beef'] }}
      />
    )

    expect(screen.queryByText('Beef')).not.toBeInTheDocument()
    expect(screen.getByText('Soup')).toBeVisible()
  })

  it('shows a topic emoji tile when there is no cover, and no image', () => {
    const { container } = render(
      <RecipeCard item={{ ...base, types: ['Dinner'], tags: ['Pasta'] }} />
    )

    expect(screen.getByText('🍝')).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelector('img')).toBeNull()
    // the hidden tile adds nothing to the link's name
    expect(
      screen.getByRole('link', { name: 'Barbacoa Dinner Pasta' })
    ).toBeVisible()
  })

  it("shows the recipe's own icon instead of the topic emoji when it has one", () => {
    render(<RecipeCard item={{ ...base, tags: ['Pasta'], icon: '🌮' }} />)

    expect(screen.getByText('🌮')).toBeVisible()
    expect(screen.queryByText('🍝')).not.toBeInTheDocument()
  })

  it('shows the cover photo, not a tile, when the recipe has a cover', () => {
    const { container } = render(
      <RecipeCard
        item={{ ...base, tags: ['Pasta'], cover: '/media/page/rec-1/abc' }}
      />
    )

    expect(container.querySelector('img')!.getAttribute('src')).toContain(
      encodeURIComponent('/media/page/rec-1/abc')
    )
    expect(screen.queryByText('🍝')).not.toBeInTheDocument()
  })

  it('shows types as light cyan chips and tags as light green chips', () => {
    render(
      <RecipeCard item={{ ...base, types: ['Dinner'], tags: ['Pasta'] }} />
    )

    expect(badgeColors('Dinner')).toEqual({
      variant: 'light',
      fill: 'var(--mantine-color-cyan-light)'
    })
    expect(badgeColors('Pasta')).toEqual({
      variant: 'light',
      fill: 'var(--mantine-color-mint-light)'
    })
  })

  it('picks the emoji from the types too, since Dessert, Soup and Side are types now', () => {
    render(
      <RecipeCard item={{ ...base, types: ['Dessert'], tags: ['Baking'] }} />
    )

    expect(screen.getByText('🍰')).toBeVisible()
  })
})
