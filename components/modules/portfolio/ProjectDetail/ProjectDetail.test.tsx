import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { ProjectDetail } from './ProjectDetail'

const item = {
  title: 'ASU Analytics Portal',
  types: ['My Projects'],
  tags: ['React', 'API'],
  timeline: '2021 - 2022',
  project: 'Arizona State University',
  projectUrl: 'https://example.com/portal'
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

const headings = ['One', 'Two', 'Three'].map((text) => ({
  id: text.toLowerCase(),
  level: 1 as const,
  text
}))

describe('ProjectDetail', () => {
  it('shows the title, meta, tags, body and a way back', () => {
    render(
      <ProjectDetail item={item}>
        <p>The body text.</p>
      </ProjectDetail>
    )

    expect(
      screen.getByRole('heading', { level: 1, name: 'ASU Analytics Portal' })
    ).toBeVisible()
    expect(screen.getByText('My Projects')).toBeVisible()
    expect(screen.getByText('2021 - 2022')).toBeVisible()
    expect(screen.getByText('Arizona State University')).toBeVisible()
    expect(screen.getByText('React')).toBeVisible()
    expect(screen.getByText('API')).toBeVisible()
    expect(screen.getByText('The body text.')).toBeVisible()
    expect(
      screen.getByRole('link', { name: /Back to portfolio/ })
    ).toHaveAttribute('href', '/portfolio')
  })

  it('opens the project in a new tab, safely, when it has an https URL', () => {
    render(<ProjectDetail item={item} />)

    const link = screen.getByRole('link', { name: /Open project/ })

    expect(link).toHaveAttribute('href', 'https://example.com/portal')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it.each([
    ['no URL', undefined],
    ['a blank URL', ''],
    ['an http URL', 'http://example.com'],
    ['a javascript: URL', 'javascript:alert(1)']
  ])('has no Open project button with %s', (_name, projectUrl) => {
    render(<ProjectDetail item={{ ...item, projectUrl }} />)

    expect(
      screen.queryByRole('link', { name: /Open project/ })
    ).not.toBeInTheDocument()
  })

  it('shows just the title and the way back when nothing else is set', () => {
    render(
      <ProjectDetail
        item={{ title: 'Bare', types: [], tags: [], timeline: '', project: '' }}
      />
    )

    expect(
      screen.getByRole('heading', { level: 1, name: 'Bare' })
    ).toBeVisible()
    expect(screen.getAllByRole('link')).toHaveLength(1)
  })

  it('shows the type in cyan, the tags in green, and Open project as the orange secondary button', () => {
    render(<ProjectDetail item={item} />)

    expect(badgeColors('My Projects').fill).toBe(
      'var(--mantine-color-cyan-light)'
    )
    expect(badgeColors('React')).toEqual({
      variant: 'light',
      fill: 'var(--mantine-color-mint-light)'
    })

    const open = screen.getByRole('link', { name: /Open project/ })
    expect(open).toHaveAttribute('data-variant', 'outline')
    expect(open.style.getPropertyValue('--button-color')).toBe(
      'var(--mantine-color-ember-outline)'
    )
  })

  it('shows the cover as a banner when the project has one', () => {
    const { container } = render(
      <ProjectDetail item={{ ...item, cover: '/media/page/p/sig' }} />
    )

    expect(container.querySelector('img')!.getAttribute('src')).toContain(
      encodeURIComponent('/media/page/p/sig')
    )
    expect(container.querySelector('[data-banner-fade]')).not.toBeNull()
  })

  it('shows only the title, with no banner, strip, image or emoji tile, when there is no cover', () => {
    const { container } = render(<ProjectDetail item={item} />)

    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('[data-banner-fade]')).toBeNull()
    expect(container.querySelector('[data-topo]')).toBeNull()
    expect(container.querySelector('[data-emoji-tile]')).toBeNull()
  })

  it('shows the title as the page h1 from PageHeader, with the summary as its sub heading', () => {
    render(
      <ProjectDetail item={{ ...item, summary: 'Dashboards for advisors.' }} />
    )

    expect(
      screen.getByRole('heading', { level: 1, name: 'ASU Analytics Portal' })
    ).toBeVisible()
    expect(screen.getByText('Dashboards for advisors.')).toBeVisible()
  })

  it('shows a table of contents beside the body when it has 3 or more headings', () => {
    render(
      <ProjectDetail item={item} headings={headings}>
        <p>The body text.</p>
      </ProjectDetail>
    )

    expect(
      screen.getByRole('navigation', { name: 'On this page' })
    ).toBeInTheDocument()
    expect(
      screen.getByText('The body text.').closest('#project-body')
    ).not.toBeNull()
  })

  it('shows no table of contents, and keeps the full width, with fewer than 3 headings', () => {
    const { container } = render(
      <ProjectDetail item={item} headings={headings.slice(0, 2)}>
        <p>The body text.</p>
      </ProjectDetail>
    )

    expect(
      screen.queryByRole('navigation', { name: 'On this page' })
    ).not.toBeInTheDocument()
    expect(container.querySelector('[data-toc]')).toBeNull()
  })
})
