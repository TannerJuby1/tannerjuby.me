import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { SubscribePage } from './SubscribePage'

const feedUrl = 'https://tannerjuby.me/feed'

describe('SubscribePage', () => {
  it('explains RSS and what this feed lists', () => {
    render(<SubscribePage feedUrl={feedUrl} />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'Subscribe' })
    ).toBeVisible()
    expect(
      screen.getByRole('heading', { level: 2, name: 'What is RSS?' })
    ).toBeVisible()
    expect(screen.getByText(/new recipes and projects/i)).toBeVisible()
  })

  it('shows the feed address in a read-only field to copy', () => {
    render(<SubscribePage feedUrl={feedUrl} />)

    const field = screen.getByRole('textbox', { name: 'Feed address' })

    expect(field).toHaveValue(feedUrl)
    expect(field).toHaveAttribute('readonly')
  })

  it('links to two readers, opening them safely in a new tab, and to the raw feed', () => {
    render(<SubscribePage feedUrl={feedUrl} />)

    for (const [name, href] of [
      ['Feedly', 'https://feedly.com'],
      ['NetNewsWire', 'https://netnewswire.com']
    ]) {
      const link = screen.getByRole('link', { name })

      expect(link).toHaveAttribute('href', href)
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    }
    expect(screen.getByRole('link', { name: /Open the feed/ })).toHaveAttribute(
      'href',
      '/feed'
    )
  })
})
