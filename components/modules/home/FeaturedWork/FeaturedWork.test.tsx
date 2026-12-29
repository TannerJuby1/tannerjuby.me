import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { FeaturedWork } from './FeaturedWork'

const items = [
  {
    id: '1',
    slug: 'asu-analytics-portal',
    title: 'ASU Analytics Portal',
    summary: 'Dashboards.',
    types: ['Web']
  },
  {
    id: '2',
    slug: 'atomic-components',
    title: 'Atomic Components',
    summary: 'A library.',
    types: []
  }
]

describe('FeaturedWork', () => {
  it('links each project to its page and links to the full portfolio', () => {
    render(<FeaturedWork items={items} />)

    expect(
      screen.getByRole('heading', { level: 2, name: 'Selected work' })
    ).toBeVisible()
    expect(
      screen.getByRole('link', { name: /ASU Analytics Portal/ })
    ).toHaveAttribute('href', '/portfolio/asu-analytics-portal')
    expect(
      screen.getByRole('link', { name: /Atomic Components/ })
    ).toHaveAttribute('href', '/portfolio/atomic-components')
    expect(screen.getByRole('link', { name: /All work/ })).toHaveAttribute(
      'href',
      '/portfolio'
    )
    expect(screen.getByText('Dashboards.')).toBeVisible()
  })

  it('renders nothing when no project is featured', () => {
    render(<FeaturedWork items={[]} />)

    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
  })
})
