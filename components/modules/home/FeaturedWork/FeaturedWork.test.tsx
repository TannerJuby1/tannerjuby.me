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

// A light-variant badge draws its fill and text from these Mantine variables;
// the theme's resolver gives them the visible dark-mode values.
function badgeColors(name: string) {
  const badge = screen.getByText(name).closest<HTMLElement>('[data-variant]')!

  return {
    variant: badge.dataset.variant,
    fill: badge.style.getPropertyValue('--badge-bg')
  }
}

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

  it('shows project types as cyan light chips', () => {
    render(<FeaturedWork items={items} />)

    expect(badgeColors('Web')).toEqual({
      variant: 'light',
      fill: 'var(--mantine-color-cyan-light)'
    })
  })

  it("shows each card with the title's initial on a tile, or its cover photo", () => {
    const { container } = render(
      <FeaturedWork
        items={[items[0]!, { ...items[1]!, cover: '/media/page/2/sig' }]}
      />
    )

    expect(screen.getByText('A').closest('[data-cover-tile]')).toHaveAttribute(
      'aria-hidden',
      'true'
    )
    expect(container.querySelectorAll('img')).toHaveLength(1)
  })
})
