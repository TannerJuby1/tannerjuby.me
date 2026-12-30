import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { SectionHeading } from './SectionHeading'

describe('SectionHeading', () => {
  it('shows its text as a level 2 heading by default', () => {
    render(<SectionHeading>Recent work</SectionHeading>)

    expect(
      screen.getByRole('heading', { name: 'Recent work', level: 2 })
    ).toBeVisible()
  })

  it('shows the requested heading level', () => {
    render(<SectionHeading level={3}>Ingredients</SectionHeading>)

    expect(
      screen.getByRole('heading', { name: 'Ingredients', level: 3 })
    ).toBeVisible()
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument()
  })
})
