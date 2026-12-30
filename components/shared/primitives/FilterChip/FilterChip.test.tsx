import { Chip } from '@mantine/core'
import { describe, expect, it } from 'vitest'

import { render, screen, userEvent } from '../../../../test-utils/render'
import { FilterChip } from './FilterChip'

describe('FilterChip', () => {
  it('is a checkbox chip that shows its selected state', async () => {
    const user = userEvent.setup()
    render(
      <Chip.Group multiple defaultValue={['Dinner']}>
        <FilterChip value='Dinner'>Dinner</FilterChip>
        <FilterChip value='Pasta'>Pasta</FilterChip>
      </Chip.Group>
    )

    const dinner = screen.getByRole('checkbox', { name: 'Dinner' })
    const pasta = screen.getByRole('checkbox', { name: 'Pasta' })

    expect(dinner).toBeChecked()
    expect(pasta).not.toBeChecked()
    expect(screen.getByText('Dinner').closest('label')).toHaveAttribute(
      'data-checked',
      'true'
    )
    expect(screen.getByText('Pasta').closest('label')).not.toHaveAttribute(
      'data-checked'
    )

    await user.click(pasta)

    expect(pasta).toBeChecked()
  })

  it('takes the filter chip style on its label, which the theme colours per mode', () => {
    render(
      <Chip.Group multiple>
        <FilterChip value='Dinner'>Dinner</FilterChip>
      </Chip.Group>
    )

    expect(screen.getByText('Dinner').closest('label')).toHaveClass('label')
  })
})
