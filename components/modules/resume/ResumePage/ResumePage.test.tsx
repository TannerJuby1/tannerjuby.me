import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { ResumePage } from './ResumePage'

const work = (
  id: string,
  order: number,
  company: string,
  linkToPortfolio = false
) => ({
  entry: {
    id,
    kind: 'Work' as const,
    role: `Role at ${company}`,
    company,
    location: 'Denver, CO',
    start: '2023-08-01',
    end: '2026-11-01',
    roleNote: '',
    linkToPortfolio,
    order
  },
  blocks: []
})

const base = {
  name: 'Tanner Juby',
  title: 'Senior Software Engineer · Denver, CO',
  summary: 'Engineer with a long profile paragraph.',
  phone: '555-0100',
  email: 'me@example.com',
  github: 'https://github.com/example',
  linkedin: 'https://www.linkedin.com/in/example',
  pdfUrl: 'https://drive.google.com/file/d/abc/view',
  skillGroups: [{ id: 's', group: 'Languages', items: ['TypeScript'] }],
  work: [work('dark', 1, 'Dark Corner Solutions', true)],
  education: [
    {
      entry: {
        id: 'edu',
        kind: 'Education' as const,
        role: 'B.S.',
        company: 'University of Colorado Denver',
        location: '',
        end: '2017-05-01',
        roleNote: '',
        linkToPortfolio: false,
        order: 4
      },
      blocks: []
    }
  ]
}

describe('ResumePage', () => {
  it('shows name, title, contact lines and sections in the old order', () => {
    render(<ResumePage {...base} />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'Tanner Juby' })
    ).toBeVisible()
    expect(
      screen.getByText('Senior Software Engineer · Denver, CO')
    ).toBeVisible()
    expect(screen.getByText('555-0100')).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'me@example.com' })
    ).toHaveAttribute('href', 'mailto:me@example.com')
    expect(screen.getByText('TJ')).toBeVisible()

    expect(
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    ).toEqual(['Profile', 'Skills', 'Experience', 'Education'])
    expect(
      screen.getByText('Engineer with a long profile paragraph.')
    ).toBeVisible()
    expect(
      screen.getByText(
        'Dark Corner Solutions | Denver, CO | August 2023 – November 2026'
      )
    ).toBeVisible()
    expect(
      screen.getByText('University of Colorado Denver | May 2017')
    ).toBeVisible()
  })

  it('opens the PDF and profile links safely in a new tab', () => {
    render(<ResumePage {...base} />)

    for (const [name, href] of [
      ['Download PDF', 'https://drive.google.com/file/d/abc/view'],
      ['GitHub', 'https://github.com/example'],
      ['LinkedIn', 'https://www.linkedin.com/in/example']
    ]) {
      const link = screen.getByRole('link', { name })
      expect(link).toHaveAttribute('href', href)
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    }
  })

  it('omits phone, email, links and empty sections when there is no data', () => {
    render(
      <ResumePage
        {...base}
        phone={undefined}
        email={undefined}
        github={undefined}
        linkedin={undefined}
        pdfUrl={undefined}
        summary=''
        skillGroups={[]}
        education={[]}
        work={[work('a', 1, 'ZenBanana')]}
      />
    )

    expect(screen.queryByText('555-0100')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /@/ })).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'Download PDF' })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'GitHub' })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: /Portfolio/ })
    ).not.toBeInTheDocument()
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    ).toEqual(['Experience'])
  })

  it('drops PDF and profile links that are not safe https links', () => {
    render(
      <ResumePage
        {...base}
        pdfUrl='javascript:alert(1)'
        github='http://github.com/example'
        linkedin='https://user:pw@www.linkedin.com/in/example'
      />
    )

    expect(
      screen.queryByRole('link', { name: 'Download PDF' })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'GitHub' })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'LinkedIn' })
    ).not.toBeInTheDocument()
  })

  it('shows the portrait when there is an avatar', () => {
    render(
      <ResumePage {...base} avatar={{ src: '/me.jpg', alt: 'Portrait' }} />
    )

    expect(screen.getByRole('img', { name: 'Portrait' })).toBeVisible()
    expect(screen.queryByText('TJ')).not.toBeInTheDocument()
  })

  it('shows Download PDF as the orange secondary button', () => {
    render(<ResumePage {...base} />)

    const pdf = screen.getByRole('link', { name: 'Download PDF' })

    expect(pdf).toHaveAttribute('data-variant', 'outline')
    expect(pdf.style.getPropertyValue('--button-color')).toBe(
      'var(--mantine-color-ember-outline)'
    )
  })
})
