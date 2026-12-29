import { describe, expect, it } from 'vitest'

import { render, screen, within } from '../../../../test-utils/render'
import { SkillGroups } from './SkillGroups'

const groups = [
  { id: 'a', group: 'Languages', items: ['TypeScript', 'Python'] },
  { id: 'b', group: 'Backend', items: ['Node.js'] }
]

describe('SkillGroups', () => {
  it('shows each group as a labelled list of its items, in the given order', () => {
    render(<SkillGroups groups={groups} />)

    const lists = screen.getAllByRole('list')
    expect(lists).toHaveLength(2)
    expect(lists[0]).toHaveAccessibleName('Languages')
    expect(
      within(lists[0]!)
        .getAllByRole('listitem')
        .map((li) => li.textContent)
    ).toEqual(['TypeScript', 'Python'])
    expect(lists[1]).toHaveAccessibleName('Backend')
    expect(screen.getByText('Node.js')).toBeVisible()
  })

  it('skips a group with no items', () => {
    render(
      <SkillGroups
        groups={[...groups, { id: 'c', group: 'Empty', items: [] }]}
      />
    )

    expect(screen.queryByText('Empty')).not.toBeInTheDocument()
  })
})
