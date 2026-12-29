import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { ResumeCard } from './ResumeCard'

describe('ResumeCard', () => {
  it('shows the title and summary and links to the resume', () => {
    render(
      <ResumeCard
        title='Software Engineer'
        summary='Ten years of shipping.'
        openToWork={false}
      />
    )

    expect(
      screen.getByRole('heading', { level: 2, name: 'Resume' })
    ).toBeVisible()
    expect(screen.getByText('Software Engineer')).toBeVisible()
    expect(screen.getByText('Ten years of shipping.')).toBeVisible()
    expect(screen.getByRole('link', { name: /View resume/ })).toHaveAttribute(
      'href',
      '/resume'
    )
  })

  it('shows the open-to-work note only when set', () => {
    const { unmount } = render(<ResumeCard title='' summary='' openToWork />)
    expect(screen.getByText('Open to work')).toBeVisible()
    unmount()

    render(<ResumeCard title='' summary='' openToWork={false} />)
    expect(screen.queryByText('Open to work')).not.toBeInTheDocument()
  })
})
