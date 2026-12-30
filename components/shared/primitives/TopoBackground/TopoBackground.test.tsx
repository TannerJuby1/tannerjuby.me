import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { render } from '../../../../test-utils/render'
import { TopoBackground } from './TopoBackground'

const layer = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-topo]')!

describe('TopoBackground', () => {
  it('is a decorative layer: hidden from screen readers, and the lines carry no text', () => {
    const { container } = render(<TopoBackground page='cookbook' />)

    expect(container.querySelector('[data-topo-layer]')).toHaveAttribute(
      'aria-hidden',
      'true'
    )
    expect(layer(container)).toBeEmptyDOMElement()
  })

  it.each([
    ['home', '/topo/berthoud-pass.svg'],
    ['portfolio', '/topo/park-range.svg'],
    ['cookbook', '/topo/snowy-range.svg'],
    ['resume', '/topo/loveland.svg'],
    ['recipe', '/topo/black-hills.svg'],
    ['project', '/topo/winter-park.svg']
  ] as const)('draws the place for the %s page', (page, file) => {
    const { container } = render(<TopoBackground page={page} />)

    expect(layer(container).style.getPropertyValue('--topo-image')).toBe(
      `url(${file})`
    )
  })

  it('is faint on pages and stronger behind the hero', () => {
    const { container: page } = render(<TopoBackground page='home' />)
    const { container: hero } = render(
      <TopoBackground page='home' variant='hero' />
    )

    expect(layer(page).style.getPropertyValue('--topo-opacity')).toBe('0.07')
    expect(layer(hero).style.getPropertyValue('--topo-opacity')).toBe('0.12')
  })

  it('has no band variant any more: only the page layer and the hero layer', () => {
    const { container } = render(<TopoBackground page='home' variant='hero' />)

    expect(layer(container)).toHaveClass('hero')
    expect(layer(container)).not.toHaveClass('topo')
    expect(
      render(<TopoBackground page='home' />).container.querySelector(
        '[data-topo]'
      )
    ).toHaveClass('topo')
  })

  it.each([
    ['home', 'Berthoud Pass · 39.80°N 105.78°W'],
    ['portfolio', 'Park Range / Mt. Zirkel · 40.79°N 106.66°W'],
    ['cookbook', 'Snowy Range / Medicine Bow Peak · 41.36°N 106.32°W'],
    ['resume', 'Loveland Ski Area · 39.68°N 105.90°W'],
    ['recipe', 'Black Hills, SD · 44.40°N 103.85°W'],
    ['project', 'Winter Park · 39.89°N 105.76°W']
  ] as const)(
    'names the place and its coordinates on the %s page',
    (page, caption) => {
      const { container } = render(<TopoBackground page={page} />)
      const element = container.querySelector('[data-topo-caption]')!

      expect(element).toHaveTextContent(caption)
      // inside the hidden layer, so screen readers skip it
      expect(element.closest('[data-topo-layer]')).toHaveAttribute(
        'aria-hidden',
        'true'
      )
    }
  )

  it.each([
    ['home', '/topo/berthoud-pass-pins.svg'],
    ['portfolio', '/topo/park-range-pins.svg'],
    ['cookbook', '/topo/snowy-range-pins.svg'],
    ['resume', '/topo/loveland-pins.svg'],
    ['recipe', '/topo/black-hills-pins.svg'],
    ['project', '/topo/winter-park-pins.svg']
  ] as const)(
    'draws the pins of the %s place as a second layer, stronger than the lines',
    (page, file) => {
      const { container } = render(<TopoBackground page={page} />)
      const pins = container.querySelector<HTMLElement>('[data-topo-pins]')!

      expect(pins.style.getPropertyValue('--topo-image')).toBe(`url(${file})`)
      expect(pins.style.getPropertyValue('--topo-opacity')).toBe('0.125')
      expect(pins).toBeEmptyDOMElement()
      expect(pins.closest('[data-topo-layer]')).not.toBeNull()
    }
  )

  it('has no pins and no caption on the hero layer', () => {
    const { container } = render(<TopoBackground page='home' variant='hero' />)

    expect(container.querySelector('[data-topo-pins]')).toBeNull()
    expect(container.querySelector('[data-topo-caption]')).toBeNull()
    expect(container.querySelector('[data-topo-layer]')).toBeNull()
  })

  // jsdom cannot compute CSS, so the stylesheet is read as text.
  const scss = () =>
    readFileSync(
      'components/shared/primitives/TopoBackground/TopoBackground.module.scss',
      'utf8'
    )
  const rule = (source: string, selector: string) =>
    source.match(
      new RegExp(`${selector.replace('.', '\\.')}\\s*\\{([^}]*)\\}`)
    )?.[1] ?? ''

  it('fills the page: a fixed layer with no height cap and no fade, the hero layer limited to the hero', () => {
    const layerRule = rule(scss(), '.layer')
    const lines = rule(scss(), '.topo')
    const hero = rule(scss(), '.hero')

    expect(layerRule).toMatch(/position:\s*fixed/)
    expect(layerRule).toMatch(/inset:\s*0\s*;/)
    expect(layerRule).toMatch(/z-index:\s*-1/)
    expect(layerRule).toMatch(/pointer-events:\s*none/)
    expect(layerRule).toMatch(/overflow:\s*hidden/)
    expect(`${layerRule}${lines}`).not.toMatch(
      /transparent|gradient|900px|height/
    )
    expect(hero).toMatch(/position:\s*absolute/)
    expect(hero).toMatch(/height:/)
    expect(hero).not.toMatch(/transparent|gradient/)
    expect(scss()).not.toMatch(/\.band/)
  })

  it('masks the pins exactly like the lines, so they cannot drift apart', () => {
    const source = scss()
    const mixin = source.match(/@mixin topo-mask\s*\{([^}]*)\}/)?.[1] ?? ''

    // both layers take their whole mask (image, size, position, repeat) from one mixin
    expect(rule(source, '.topo')).toContain('@include topo-mask')
    expect(rule(source, '.pins')).toContain('@include topo-mask')
    expect(mixin).toMatch(/mask-size:\s*cover/)
    expect(mixin).toMatch(/mask-position:\s*center/)
    expect(mixin).toMatch(/mask-image:\s*var\(--topo-image\)/)
  })

  it('shows the caption at the shared caption opacity', () => {
    const { container } = render(<TopoBackground page='home' />)

    expect(
      container
        .querySelector<HTMLElement>('[data-topo-caption]')!
        .style.getPropertyValue('--topo-caption-opacity')
    ).toBe('0.125')
  })

  it('hides the pins and the caption on narrow screens, where 9px labels would not read', () => {
    expect(rule(scss(), '.pins')).toMatch(
      /@media \(max-width: 47\.99em\)[^}]*display:\s*none/
    )
  })

  it('keeps the caption small, mono, quiet, out of the way of clicks and off narrow screens', () => {
    const caption = rule(scss(), '.caption')

    expect(caption).toMatch(
      /font-family:\s*var\(--mantine-font-family-monospace\)/
    )
    expect(caption).toMatch(/font-size:\s*10px/)
    expect(caption).toMatch(/font-weight:\s*400/)
    expect(caption).toMatch(/opacity:\s*var\(--topo-caption-opacity\)/)
    expect(caption).toMatch(/text-transform:\s*uppercase/)
    expect(caption).toMatch(/color:\s*var\(--topo-line\)/)
    expect(caption).toMatch(/position:\s*absolute/)
    // hidden below the sm breakpoint (48em) where it would crowd
    expect(scss()).toMatch(
      /@media \(max-width: 47\.99em\)\s*\{[^}]*\.caption[^}]*display:\s*none|\.caption\s*\{[^}]*@media \(max-width: 47\.99em\)\s*\{[^}]*display:\s*none/
    )
  })
})
