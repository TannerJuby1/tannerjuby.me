import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { SiteFooter } from './SiteFooter'

describe('SiteFooter', () => {
  it('shows the copyright year and the social and feed links', () => {
    render(
      <SiteFooter
        year={2031}
        githubUrl='https://github.com/someone'
        linkedinUrl='https://www.linkedin.com/in/someone'
      />
    )

    expect(screen.getByText(/© 2031/)).toBeVisible()
    expect(screen.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/someone'
    )
    expect(screen.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute(
      'href',
      'https://www.linkedin.com/in/someone'
    )
    // the link explains RSS (the feed itself is at /feed)
    expect(screen.getByRole('link', { name: 'RSS' })).toHaveAttribute(
      'href',
      '/subscribe'
    )
  })

  it('omits a social link that is not set', () => {
    render(<SiteFooter year={2031} />)

    expect(
      screen.queryByRole('link', { name: 'GitHub' })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'LinkedIn' })
    ).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'RSS' })).toBeVisible()
  })
})
