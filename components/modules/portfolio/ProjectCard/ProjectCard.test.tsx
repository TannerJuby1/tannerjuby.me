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
})
