import { describe, expect, it } from 'vitest'

import type { ScalableSection } from '../../../../lib/recipes/display'
import {
  render,
  screen,
  userEvent,
  within
} from '../../../../test-utils/render'
import { RecipeIngredients } from './RecipeIngredients'

const line = {
  variant: '',
  note: '',
  scales: true,
  alternative: false
}

const sections: ScalableSection[] = [
  {
    group: 'Wet Ingredients',
    lines: [
      { ...line, name: 'Butter', quantity: 8, unit: 'tbsp', grams: 226 },
      { ...line, name: 'Egg', quantity: 2, unit: 'large' },
      {
        ...line,
        name: 'Olive oil',
        quantity: 2,
        unit: 'tbsp',
        alternative: true
      }
    ]
  },
  {
    group: '',
    lines: [
      {
        ...line,
        name: 'Salt',
        variant: 'coarse',
        note: 'to taste',
        scales: false
      },
      { ...line, name: 'Onion', quantity: 1, note: 'thinly sliced' }
    ]
  }
]

function renderIngredients(props: { servings?: number } = {}) {
  return render(
    <RecipeIngredients
      sections={sections}
      cookMode={<p>cook mode slot</p>}
      facts={<p>facts slot</p>}
      {...props}
    >
      <p>The instructions.</p>
    </RecipeIngredients>
  )
}

const items = () => screen.getAllByRole('listitem')

describe('RecipeIngredients', () => {
  it('shows the lines as written at 1x, grouped under their headings', () => {
    renderIngredients()

    expect(
      screen.getByRole('heading', { level: 3, name: 'Wet Ingredients' })
    ).toBeVisible()
    expect(items()[0]).toHaveTextContent('8 tbsp (226 g) butter')
    expect(items()[1]).toHaveTextContent('2 large eggs')
    expect(items()[3]).toHaveTextContent('coarse salt, to taste')
    expect(items()[4]).toHaveTextContent('1 onion, thinly sliced')
    expect(screen.getByRole('radio', { name: '1x' })).toBeChecked()
    expect(screen.queryByText(/Cooking times and pan sizes/)).toBeNull()
  })

  it('offers 1x, 1.5x, 2x and 3x in a labelled control', () => {
    renderIngredients()

    const control = screen.getByRole('radiogroup', { name: 'Yield' })

    expect(
      within(control)
        .getAllByRole('radio')
        .map((radio) => (radio as HTMLInputElement).value)
    ).toEqual(['1', '1.5', '2', '3'])
  })

  it('rescales every scaling line at 2x and leaves to-taste lines alone', async () => {
    renderIngredients()

    await userEvent.click(screen.getByText('2x'))

    expect(items()[0]).toHaveTextContent('1 cup (452 g) butter')
    expect(items()[1]).toHaveTextContent('4 large eggs')
    expect(items()[3]).toHaveTextContent('coarse salt, to taste')
    expect(items()[4]).toHaveTextContent('2 onions, thinly sliced')
  })

  it('rescales at 1.5x and 3x, and returns to the original at 1x', async () => {
    renderIngredients()

    await userEvent.click(screen.getByText('1.5x'))
    expect(items()[1]).toHaveTextContent('3 large eggs')

    await userEvent.click(screen.getByText('3x'))
    expect(items()[1]).toHaveTextContent('6 large eggs')

    await userEvent.click(screen.getByText('1x'))
    expect(items()[0]).toHaveTextContent('8 tbsp (226 g) butter')
    expect(items()[1]).toHaveTextContent('2 large eggs')
  })

  it('prefixes an alternative with "or"', () => {
    renderIngredients()

    expect(items()[2]).toHaveTextContent('or 2 tbsp olive oil')
    expect(items()[0]).not.toHaveTextContent(/^or /)
  })

  it('accents every quantity in bold at 1x, and the to-taste line stays plain', () => {
    renderIngredients()

    const accented = Array.from(document.querySelectorAll('[data-accent]'))

    expect(accented.map((node) => node.textContent)).toEqual([
      '8 tbsp',
      '2 large',
      '2 tbsp',
      '1'
    ])
    expect(accented[0]).toHaveStyle({ fontWeight: '700' })
    expect((accented[0] as HTMLElement).style.color).toBe(
      'var(--mantine-color-mint-text)'
    )
    expect(screen.queryByText(/Scaled to/)).not.toBeInTheDocument()
  })

  it('keeps the quantities accented at 2x, with the scaled amounts', async () => {
    renderIngredients()
    await userEvent.click(screen.getByText('2x'))

    const accented = Array.from(document.querySelectorAll('[data-accent]')).map(
      (node) => node.textContent
    )
    // the to-taste salt line has no accented amount
    expect(accented).toEqual(['1 cup', '4 large', '¼ cup', '2'])
  })

  it('says it is scaled and that times and pans do not scale, only when not 1x', async () => {
    renderIngredients()
    await userEvent.click(screen.getByText('2x'))

    expect(screen.getByText(/Scaled to 2x/)).toBeVisible()
    expect(
      screen.getByText(
        "Cooking times and pan sizes don't scale; check doneness."
      )
    ).toBeVisible()
  })

  it('scales the servings', async () => {
    renderIngredients({ servings: 3 })
    expect(screen.getByText('Serves')).toBeVisible()
    expect(screen.getByText('3')).toBeVisible()

    await userEvent.click(screen.getByText('1.5x'))

    expect(screen.getByText('4 ½')).toBeVisible()
  })

  it('shows no servings when none are set, and shows the slots and body', () => {
    renderIngredients()

    expect(screen.queryByText('Serves')).toBeNull()
    expect(screen.getByText('cook mode slot')).toBeVisible()
    expect(screen.getByText('facts slot')).toBeVisible()
    expect(screen.getByText('The instructions.')).toBeVisible()
  })

  it('sticks the yield bar below the site header, not at the very top', () => {
    renderIngredients()

    const bar = screen
      .getByText('Yield')
      .closest<HTMLElement>('[style*="sticky"]')!

    expect(bar.style.position).toBe('sticky')
    expect(bar.style.top).toBe('var(--site-header-height, 0px)')
    // above the header's fade (the header is z-index 100, see
    // SiteHeader.module.scss) so the bar stays crisp, below Mantine's drawer (200)
    expect(Number(bar.style.zIndex)).toBeGreaterThan(100)
    expect(Number(bar.style.zIndex)).toBeLessThan(200)
  })
})
