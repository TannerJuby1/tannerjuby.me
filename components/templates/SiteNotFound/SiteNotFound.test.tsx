import { describe, expect, it, vi } from 'vitest'

import { render, screen } from '../../../test-utils/render'
import { SiteNotFound } from './SiteNotFound'

// Next's Link needs the router only to navigate; rendering it as an anchor is enough here.
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: Record<string, unknown>) => (
    <a href={href as string} {...props}>
      {children as never}
    </a>
  )
}))

describe('SiteNotFound', () => {
  it('says the page was not found and offers a way home', () => {
    render(<SiteNotFound />)

    expect(
      screen.getByRole('heading', { name: 'Page not found' })
    ).toBeVisible()
    expect(screen.getByRole('link', { name: 'Go home' })).toHaveAttribute(
      'href',
      '/'
    )
  })

  it('links to the resume, portfolio and cookbook', () => {
    render(<SiteNotFound />)

    expect(screen.getByRole('link', { name: 'Resume' })).toHaveAttribute(
      'href',
      '/resume'
    )
    expect(screen.getByRole('link', { name: 'Portfolio' })).toHaveAttribute(
      'href',
      '/portfolio'
    )
    expect(screen.getByRole('link', { name: 'Cookbook' })).toHaveAttribute(
      'href',
      '/cookbook'
    )
  })
})
