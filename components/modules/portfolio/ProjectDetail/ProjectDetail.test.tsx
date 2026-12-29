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
})
