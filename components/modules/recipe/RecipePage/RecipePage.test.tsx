import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { RecipePage, type RecipePageRecipe } from './RecipePage'

const recipe: RecipePageRecipe = {
  title: 'Sourdough Muffins',
  overview: 'With optional blueberry variation',
  icon: '⭐',
  tags: ['Breakfast', 'Baking & Bread'],
  servings: 12
}

const sections = [
  {
    group: 'Wet',
    lines: [
      {
        name: 'Butter',
        quantity: 8,
        unit: 'tbsp',
        variant: '',
        note: '',
        scales: true,
        alternative: false
      }
    ]
  }
]

function renderPage(over: Partial<RecipePageRecipe> = {}) {
  return render(
    <RecipePage recipe={{ ...recipe, ...over }} sections={sections}>
      <p>Mix and bake.</p>
    </RecipePage>
  )
}

describe('RecipePage', () => {
  it('shows the title, overview, a way back, the ingredients and the body', () => {
    renderPage()

    expect(
      screen.getByRole('heading', { level: 1, name: /Sourdough Muffins/ })
    ).toBeVisible()
    expect(screen.getByText('With optional blueberry variation')).toBeVisible()
    expect(
      screen.getByRole('link', { name: /Back to cookbook/ })
    ).toHaveAttribute('href', '/cookbook')
    expect(
      screen.getByRole('heading', { level: 2, name: 'Ingredients' })
    ).toBeVisible()
    expect(screen.getByRole('listitem')).toHaveTextContent('8 tbsp butter')
    expect(screen.getByText('Mix and bake.')).toBeVisible()
    expect(screen.getByRole('switch', { name: 'Cook mode' })).toBeVisible()
  })

  it('links each tag to the cookbook filtered by it', () => {
    renderPage()

    expect(screen.getByRole('link', { name: 'Breakfast' })).toHaveAttribute(
      'href',
      '/cookbook?tag=Breakfast'
    )
    expect(
      screen.getByRole('link', { name: 'Baking & Bread' })
    ).toHaveAttribute('href', '/cookbook?tag=Baking+%26+Bread')
  })

  it('shows servings, total time and source only when they are set', () => {
    renderPage({
      totalMinutes: 90,
      sourceUrl: 'https://example.com/muffins'
    })

    expect(screen.getByText('12')).toBeVisible()
    expect(screen.getByText('1 h 30 min')).toBeVisible()
    const source = screen.getByRole('link', { name: /Source/ })
    expect(source).toHaveAttribute('href', 'https://example.com/muffins')
    expect(source).toHaveAttribute('rel', 'noopener noreferrer')
    expect(source).toHaveAttribute('target', '_blank')
  })

  it('shows none of the facts when none are set', () => {
    renderPage({ servings: undefined })

    expect(screen.queryByText('Serves')).toBeNull()
    expect(screen.queryByText('Total time')).toBeNull()
    expect(screen.queryByRole('link', { name: /Source/ })).toBeNull()
  })

  it.each([
    ['an http URL', 'http://example.com/a'],
    ['a javascript: URL', 'javascript:alert(1)'],
    ['a URL with credentials', 'https://user:pass@example.com/a']
  ])('has no Source link for %s', (_name, sourceUrl) => {
    renderPage({ sourceUrl })

    expect(screen.queryByRole('link', { name: /Source/ })).toBeNull()
  })

  it('has no subtitle or tag row when the recipe has none', () => {
    renderPage({ overview: '', tags: [] })

    expect(screen.getAllByRole('link')).toHaveLength(1)
  })
})
