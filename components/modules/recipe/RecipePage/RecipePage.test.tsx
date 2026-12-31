import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { RecipePage, type RecipePageRecipe } from './RecipePage'

const recipe: RecipePageRecipe = {
  slug: 'sourdough-muffins',
  title: 'Sourdough Muffins',
  overview: 'With optional blueberry variation',
  icon: '⭐',
  types: ['Breakfast', 'Side'],
  tags: ['Baking & Bread'],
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

// A light-variant badge draws its fill and text from these Mantine variables;
// the theme's resolver gives them the visible dark-mode values.
function badgeColors(name: string) {
  const badge = screen.getByText(name).closest<HTMLElement>('[data-variant]')!

  return {
    variant: badge.dataset.variant,
    fill: badge.style.getPropertyValue('--badge-bg')
  }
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

  it('links each type and each tag to the cookbook filtered by it', () => {
    renderPage()

    expect(screen.getByRole('link', { name: 'Breakfast' })).toHaveAttribute(
      'href',
      '/cookbook?type=Breakfast'
    )
    expect(screen.getByRole('link', { name: 'Side' })).toHaveAttribute(
      'href',
      '/cookbook?type=Side'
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

  it('shows who the recipe is from as plain text, not a link', () => {
    const without = renderPage()
    const linksBefore = screen.getAllByRole('link').length
    without.unmount()

    renderPage({ originalAuthor: 'Grandma June' })

    expect(screen.getByText('From')).toBeVisible()
    expect(screen.getByText('Grandma June')).toBeVisible()
    expect(screen.queryByRole('link', { name: /Grandma June/ })).toBeNull()
    expect(screen.getAllByRole('link')).toHaveLength(linksBefore)
  })

  it('shows no From fact when there is no original author', () => {
    renderPage({ originalAuthor: '' })

    expect(screen.queryByText('From')).toBeNull()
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
    renderPage({ overview: '', types: [], tags: [] })

    expect(screen.getAllByRole('link')).toHaveLength(1)
  })

  it('shows types as cyan chips and tags as green chips', () => {
    renderPage()

    expect(badgeColors('Breakfast')).toEqual({
      variant: 'light',
      fill: 'var(--mantine-color-cyan-light)'
    })
    expect(badgeColors('Baking & Bread')).toEqual({
      variant: 'light',
      fill: 'var(--mantine-color-mint-light)'
    })
  })

  it('shows the source as the bordered orange link-out button', () => {
    renderPage({ sourceUrl: 'https://example.com/original' })

    const source = screen.getByRole('link', { name: /Source/ })

    expect(source).toHaveAttribute('data-variant', 'outline')
    expect(source.style.getPropertyValue('--button-color')).toBe(
      'var(--mantine-color-ember-outline)'
    )
  })

  it('shows the cover as a banner and no emoji tile when the recipe has a cover', () => {
    const { container } = renderPage({ cover: '/media/page/r/sig' })

    expect(container.querySelector('img')!.getAttribute('src')).toContain(
      encodeURIComponent('/media/page/r/sig')
    )
    expect(container.querySelector('[data-emoji-tile]')).toBeNull()
    expect(container.querySelector('[data-topo]')).toBeNull()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Sourdough Muffins' })
    ).toBeVisible()
  })

  it('shows no banner, strip or image when there is no cover', () => {
    const { container } = renderPage()

    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('[data-banner-fade]')).toBeNull()
    expect(container.querySelector('[data-topo]')).toBeNull()
  })

  it("shows the recipe's own icon as a hidden emoji tile left of the title when there is no cover", () => {
    const { container } = renderPage()
    const tile = container.querySelector<HTMLElement>('[data-emoji-tile]')!
    const title = screen.getByRole('heading', { level: 1 })

    expect(tile).toHaveTextContent('⭐')
    expect(tile).toHaveAttribute('aria-hidden', 'true')
    // before the title, in the same row
    expect(tile.parentElement).toBe(title.parentElement)
    expect(
      tile.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    // the tile colour is the slug's (slug 'sourdough-muffins' -> see lib/covers tests for the hash)
    expect(tile).toHaveAttribute('data-tone', '3')
  })

  it('uses the topic emoji when the recipe has no icon of its own', () => {
    const { container } = renderPage({ icon: undefined })

    expect(container.querySelector('[data-emoji-tile]')).toHaveTextContent('🥞')
  })
})
