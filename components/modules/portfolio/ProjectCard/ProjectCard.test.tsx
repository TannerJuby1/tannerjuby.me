import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { ProjectCard } from './ProjectCard'

const item = {
  slug: 'asu-analytics-portal',
  title: 'ASU Analytics Portal',
  types: ['My Projects'],
  tags: ['React', 'API', 'Vite', 'Storybook', 'Typescript', 'PostgreSQL'],
  timeline: '2021 - 2022',
  project: 'Arizona State University',
  summary: 'Dashboards for advisors.'
}

// A light-variant badge draws its fill and text from these Mantine variables;
// the theme's resolver gives them the visible dark-mode values.
function badgeColors(name: string) {
  const badge = screen.getByText(name).closest<HTMLElement>('[data-variant]')!

  return {
    variant: badge.dataset.variant,
    fill: badge.style.getPropertyValue('--badge-bg')
  }
}

describe('ProjectCard', () => {
  it('links to the project page and shows what the project is', () => {
    render(<ProjectCard item={item} />)

    expect(
      screen.getByRole('link', { name: /ASU Analytics Portal/ })
    ).toHaveAttribute('href', '/portfolio/asu-analytics-portal')
    expect(
      screen.getByRole('heading', { level: 3, name: 'ASU Analytics Portal' })
    ).toBeVisible()
    expect(screen.getByText('My Projects')).toBeVisible()
    expect(
      screen.getByText('2021 - 2022 · Arizona State University')
    ).toBeVisible()
    expect(screen.getByText('Dashboards for advisors.')).toBeVisible()
  })

  it('shows at most four tags', () => {
    render(<ProjectCard item={item} />)

    for (const tag of ['React', 'API', 'Vite', 'Storybook']) {
      expect(screen.getByText(tag)).toBeVisible()
    }
    expect(screen.queryByText('Typescript')).not.toBeInTheDocument()
    expect(screen.queryByText('PostgreSQL')).not.toBeInTheDocument()
  })

  it('leaves out what is not set', () => {
    render(
      <ProjectCard
        item={{
          ...item,
          types: [],
          tags: [],
          timeline: '',
          project: '',
          summary: ''
        }}
      />
    )

    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(
      'ASU Analytics Portal'
    )
    expect(screen.queryByText(/·/)).not.toBeInTheDocument()
    expect(
      screen.queryByText('Dashboards for advisors.')
    ).not.toBeInTheDocument()
  })

  it('shows only the part of timeline and project that is set', () => {
    render(<ProjectCard item={{ ...item, project: '' }} />)

    expect(screen.getByText('2021 - 2022')).toBeVisible()
  })

  it('shows the type in cyan and the tags in green, both light chips', () => {
    render(<ProjectCard item={item} />)

    expect(badgeColors('My Projects')).toEqual({
      variant: 'light',
      fill: 'var(--mantine-color-cyan-light)'
    })
    expect(badgeColors('React')).toEqual({
      variant: 'light',
      fill: 'var(--mantine-color-mint-light)'
    })
  })

  it("shows a topo tile with the title's initial, or the cover photo when there is one", () => {
    const { container, rerender } = render(<ProjectCard item={item} />)

    expect(screen.getByText('A').closest('[data-cover-tile]')).toHaveAttribute(
      'aria-hidden',
      'true'
    )
    expect(container.querySelector('img')).toBeNull()

    rerender(<ProjectCard item={{ ...item, cover: '/media/page/p-1/sig' }} />)

    expect(container.querySelector('img')!.getAttribute('src')).toContain(
      encodeURIComponent('/media/page/p-1/sig')
    )
    expect(screen.queryByText('A')).not.toBeInTheDocument()
  })
})
