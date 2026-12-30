import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { CardCover } from './CardCover'

const tile = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-cover-tile]')

describe('CardCover', () => {
  it('shows the photo when the row has a cover, and no tile', () => {
    const { container } = render(
      <CardCover
        kind='recipe'
        slug='sourdough-bread'
        title='Sourdough Bread'
        tags={['Sourdough']}
        cover='/media/page/abc/sig'
      />
    )
    const image = container.querySelector('img')!

    // the card's link already names the recipe, so the photo is decorative
    expect(image).toHaveAttribute('alt', '')
    expect(image.getAttribute('src')).toContain(
      encodeURIComponent('/media/page/abc/sig')
    )
    expect(tile(container)).toBeNull()
  })

  it('shows the topic emoji for a recipe with no cover, hidden from screen readers', () => {
    const { container } = render(
      <CardCover
        kind='recipe'
        slug='creamy-carbonara'
        title='Creamy Bacon Carbonara'
        tags={['Dinner', 'Pasta', 'Pork']}
      />
    )

    // Pasta outranks Pork
    expect(screen.getByText('🍝')).toBeVisible()
    expect(tile(container)).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelector('img')).toBeNull()
  })

  it("lets the recipe's own Notion icon win over the topic emoji", () => {
    render(
      <CardCover kind='recipe' slug='x' title='X' tags={['Pasta']} icon='🌮' />
    )

    expect(screen.getByText('🌮')).toBeVisible()
    expect(screen.queryByText('🍝')).not.toBeInTheDocument()
  })

  it('falls back to the plate when nothing matches', () => {
    render(<CardCover kind='recipe' slug='x' title='Mystery' tags={[]} />)

    expect(screen.getByText('🍽️')).toBeVisible()
  })

  it("shows a project's initial on a topo tile picked from its slug", () => {
    const { container } = render(
      <CardCover
        kind='project'
        slug='atomic-components'
        title='Atomic Components'
      />
    )
    const element = tile(container)!

    expect(screen.getByText('A')).toBeVisible()
    expect(element).toHaveAttribute('aria-hidden', 'true')
    // slug -> tile 03, offset 40% 8%, not mirrored; tone 1 (see lib/topo and lib/covers tests)
    expect(element.style.getPropertyValue('--tile-image')).toBe(
      'url(/topo/tiles/tile-03.svg)'
    )
    expect(element.style.getPropertyValue('--tile-x')).toBe('40%')
    expect(element.style.getPropertyValue('--tile-y')).toBe('8%')
    expect(element.style.getPropertyValue('--tile-flip')).toBe('1')
    expect(element).toHaveAttribute('data-tone', '1')
  })

  it('mirrors a tile when the slug says so', () => {
    const { container } = render(
      <CardCover kind='project' slug='' title='Zed' />
    )

    expect(tile(container)!.style.getPropertyValue('--tile-flip')).toBe('-1')
  })

  it('shows a project cover photo instead of the tile', () => {
    const { container } = render(
      <CardCover
        kind='project'
        slug='burnout'
        title='Burnout'
        cover='/media/page/def/sig'
      />
    )

    expect(container.querySelector('img')).not.toBeNull()
    expect(tile(container)).toBeNull()
    expect(screen.queryByText('B')).not.toBeInTheDocument()
  })

  // jsdom cannot compute CSS, so the containment is checked in two parts: the
  // markup (the pattern and the photo sit directly in the cover box) and the
  // stylesheet (that box is the positioned, clipping, 16:9 ancestor).
  it('keeps the tile, the emoji tile and the photo directly inside the clipping cover box, never on the card', () => {
    const { container } = render(
      <a href='/x' data-testid='card'>
        <CardCover kind='project' slug='a' title='A' />
        <CardCover kind='recipe' slug='b' title='B' />
        <CardCover kind='recipe' slug='c' title='C' cover='/media/page/c/sig' />
      </a>
    )
    const card = screen.getByTestId('card')
    const covers = [...container.querySelectorAll('[data-cover-tile], img')]

    expect(covers).toHaveLength(3)
    for (const element of covers) {
      expect(element.parentElement).toHaveClass('frame')
      expect(element.parentElement).not.toBe(card)
    }
    // the card itself carries none of the tile's mask variables
    expect(card.getAttribute('style')).toBeNull()
  })

  it('styles the cover box as positioned, clipping and 16:9, with the pattern inside it at a fine scale and low opacity', () => {
    const scss = readFileSync(
      'components/shared/primitives/CardCover/CardCover.module.scss',
      'utf8'
    )
    const rule = (selector: string) =>
      scss.match(
        new RegExp(
          `${selector.replace('[', '\\[').replace(']', '\\]')}\\s*\\{([^}]*)\\}`
        )
      )?.[1] ?? ''

    expect(rule('.frame')).toMatch(/position:\s*relative/)
    expect(rule('.frame')).toMatch(/overflow:\s*hidden/)
    expect(rule('.frame')).toMatch(/aspect-ratio:\s*16\s*\/\s*9/)
    // the tile fills the box, so its ::before is positioned against the box
    expect(rule('.tile')).toMatch(/position:\s*absolute/)
    const pattern = rule('.tile[data-topo-tile]::before')
    const opacity = Number(pattern.match(/opacity:\s*([\d.]+)/)?.[1])

    expect(opacity).toBeGreaterThanOrEqual(0.14)
    expect(opacity).toBeLessThanOrEqual(0.2)
    // never larger than 130% of the box, or only a few giant rings show
    expect(
      Number(pattern.match(/mask-size:\s*(\d+)%/)?.[1])
    ).toBeLessThanOrEqual(130)
  })
})
