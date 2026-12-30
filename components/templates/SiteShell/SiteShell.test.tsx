import { readFileSync } from 'node:fs'

import { describe, expect, it, vi } from 'vitest'

import { render, screen } from '../../../test-utils/render'
import { SiteShell } from './SiteShell'

vi.mock('next/navigation', () => ({ usePathname: () => '/' }))

describe('SiteShell', () => {
  it('puts a skip link first, then the header, the page content and the footer', () => {
    render(
      <SiteShell year={2031}>
        <p>Page body</p>
      </SiteShell>
    )

    const skip = screen.getByRole('link', { name: 'Skip to content' })

    expect(skip).toHaveAttribute('href', '#main')
    expect(screen.getByRole('banner')).toBeVisible()
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main')
    expect(screen.getByRole('main')).toHaveTextContent('Page body')
    expect(screen.getByRole('contentinfo')).toHaveTextContent('© 2031')
    expect(
      skip.compareDocumentPosition(screen.getByRole('banner')) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
  })

  it('defines the header height once, and keeps the skip target and anchors clear of the sticky header', () => {
    const scss = readFileSync(
      'components/templates/SiteShell/SiteShell.module.scss',
      'utf8'
    )

    expect(scss).toMatch(/--site-header-height:\s*76px/)
    expect(scss).toMatch(
      /\.main\s*\{[^}]*scroll-margin-top:\s*var\(--site-header-height\)/
    )
    expect(scss).toMatch(
      /\.main\s+:where\(\[id\]\)\s*\{[^}]*scroll-margin-top:\s*calc\(\s*var\(--site-header-height\)/
    )
    // the skip link stays above the header
    expect(scss).toMatch(/\.skip\s*\{[^}]*z-index:\s*1000/)
  })
})
