import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { BookmarkBlock } from './BookmarkBlock'

describe('BookmarkBlock', () => {
  it('is one link card showing the caption and the site it leads to', () => {
    render(
      <BookmarkBlock
        url='https://www.example.com/posts/1?x=1'
        caption={[{ text: 'Read the write-up' }]}
      />
    )

    const card = screen.getByRole('link', { name: /Read the write-up/ })

    expect(card).toHaveAttribute('href', 'https://www.example.com/posts/1?x=1')
    expect(card).toHaveAttribute('target', '_blank')
    expect(card).toHaveAttribute('rel', 'noopener noreferrer')
    expect(card).toHaveTextContent('www.example.com')
  })

  it('shows the address when there is no caption', () => {
    render(<BookmarkBlock url='https://example.com/post' caption={[]} />)

    expect(
      screen.getByRole('link', { name: /example\.com\/post/ })
    ).toBeVisible()
  })

  it('shows the caption in the cyan link colour', () => {
    render(
      <BookmarkBlock
        url='https://www.example.com/posts/1'
        caption={[{ text: 'Read the write-up' }]}
      />
    )

    expect(screen.getByText('Read the write-up').style.color).toBe(
      'var(--mantine-color-cyan-text)'
    )
  })
})
