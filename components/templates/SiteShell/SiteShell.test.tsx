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
})
