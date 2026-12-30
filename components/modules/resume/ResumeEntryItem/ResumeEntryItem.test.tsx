import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { ResumeEntryItem } from './ResumeEntryItem'

const bullets = [
  {
    type: 'list' as const,
    ordered: false,
    items: [
      { runs: [{ text: 'Led the platform rewrite.' }], children: [] },
      { runs: [{ text: 'Mentored four engineers.' }], children: [] }
    ]
  }
]

const entry = {
  id: 'dept',
  kind: 'Work' as const,
  role: 'Senior Software Engineer / Engineering Manager',
  company: 'DEPT',
  location: 'Denver, CO',
  start: '2018-03-01',
  end: '2023-08-01',
  roleNote: 'Manager: March 2022 – August 2023',
  linkToPortfolio: true,
  order: 2
}

describe('ResumeEntryItem', () => {
  it('shows the role, the meta line and the bullets', () => {
    render(<ResumeEntryItem entry={entry} blocks={bullets} />)

    expect(
      screen.getByRole('heading', {
        name: 'Senior Software Engineer / Engineering Manager'
      })
    ).toBeVisible()
    expect(
      screen.getByText(
        'DEPT | Denver, CO | March 2018 – August 2023 (Manager: March 2022 – August 2023)'
      )
    ).toBeVisible()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByText('Led the platform rewrite.')).toBeVisible()
  })

  it('links to the portfolio only when the entry asks for it', () => {
    const { unmount } = render(<ResumeEntryItem entry={entry} blocks={[]} />)

    expect(screen.getByRole('link', { name: /Portfolio/ })).toHaveAttribute(
      'href',
      '/portfolio'
    )
    unmount()

    render(
      <ResumeEntryItem
        entry={{ ...entry, linkToPortfolio: false }}
        blocks={[]}
      />
    )

    expect(
      screen.queryByRole('link', { name: /Portfolio/ })
    ).not.toBeInTheDocument()
  })

  it('renders no bullets for an entry without a body', () => {
    render(<ResumeEntryItem entry={entry} blocks={[]} />)

    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  it('shows an education entry with only its end date', () => {
    render(
      <ResumeEntryItem
        entry={{
          ...entry,
          kind: 'Education',
          role: 'B.S. Computer Science',
          company: 'University of Colorado Denver',
          location: '',
          start: undefined,
          end: '2017-05-01',
          roleNote: '',
          linkToPortfolio: false
        }}
        blocks={[]}
      />
    )

    expect(
      screen.getByText('University of Colorado Denver | May 2017')
    ).toBeVisible()
  })
})
