import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { RecipeFact } from './RecipeFact'

describe('RecipeFact', () => {
  it('shows the label and its value', () => {
    render(<RecipeFact label='Total time'>1 h 30 min</RecipeFact>)

    expect(screen.getByText('Total time')).toBeVisible()
    expect(screen.getByText('1 h 30 min')).toBeVisible()
  })
})
