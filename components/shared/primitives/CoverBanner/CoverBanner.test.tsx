import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { render } from '../../../../test-utils/render'
import { CoverBanner } from './CoverBanner'

describe('CoverBanner', () => {
  it('shows the cover as a decorative photo with a fade over its lower edge', () => {
    const { container } = render(<CoverBanner cover='/media/page/abc/sig' />)
    const image = container.querySelector('img')!

    expect(image).toHaveAttribute('alt', '')
    expect(image.getAttribute('src')).toContain(
      encodeURIComponent('/media/page/abc/sig')
    )
    expect(container.querySelector('[data-banner-fade]')).toHaveAttribute(
      'aria-hidden',
      'true'
    )
    expect(container.querySelector('[data-topo]')).toBeNull()
    // the photo and the fade are directly inside the clipping banner box
    expect(image.parentElement).toHaveClass('banner')
    expect(container.querySelector('[data-banner-fade]')!.parentElement).toBe(
      image.parentElement
    )
  })

  it('is nothing at all when there is no cover: no strip, no image, no element', () => {
    const { container } = render(<CoverBanner />)

    expect(
      container.querySelector('img, [data-topo], [data-banner-fade]')
    ).toBeNull()
    expect(container.querySelector('.banner')).toBeNull()
  })

  it('draws the photo at the shared photo opacity so the topo shows through', () => {
    const scss = readFileSync(
      'components/shared/primitives/CoverBanner/CoverBanner.module.scss',
      'utf8'
    )

    expect(scss).toMatch(/\.photo\s*\{[^}]*opacity:\s*var\(--photo-opacity\)/)
  })
})
