import { describe, expect, it, vi } from 'vitest'

import { render, screen, userEvent } from '../../../test-utils/render'
import { SiteError } from './SiteError'

describe('SiteError', () => {
  it('says something went wrong and retries when asked', async () => {
    const retry = vi.fn<() => void>()

    render(<SiteError retry={retry} />)

    expect(
      screen.getByRole('heading', { name: 'Something went wrong' })
    ).toBeVisible()

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(retry).toHaveBeenCalledOnce()
  })
})
