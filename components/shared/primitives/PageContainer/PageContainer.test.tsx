import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { PageContainer } from './PageContainer'

describe('PageContainer', () => {
  it('is the one content width of every page', () => {
    render(
      <>
        <PageContainer data-testid='a'>one</PageContainer>
        <PageContainer data-testid='b' py='xl' component='section'>
          two
        </PageContainer>
      </>
    )

    const width = (id: string) =>
      screen.getByTestId(id).style.getPropertyValue('--container-size')

    expect(width('a')).toBe('var(--container-size-lg)')
    expect(width('b')).toBe(width('a'))
    expect(screen.getByTestId('b').tagName).toBe('SECTION')
  })
})
