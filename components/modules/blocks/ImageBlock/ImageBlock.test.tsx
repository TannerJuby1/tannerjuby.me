import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { ImageBlock } from './ImageBlock'

describe('ImageBlock', () => {
  it('shows the image through the optimizer with its caption as alt text and caption', () => {
    render(
      <ImageBlock
        src='/media/block/abc/sig'
        caption={[{ text: 'A loaf of ' }, { text: 'bread', bold: true }]}
      />
    )

    const image = screen.getByRole('img', { name: 'A loaf of bread' })

    expect(image.getAttribute('src')).toContain(
      encodeURIComponent('/media/block/abc/sig')
    )
    expect(screen.getByText('bread')).toBeVisible()
  })

  it('has no caption element and empty alt text when there is no caption', () => {
    const { container } = render(
      <ImageBlock src='/media/block/abc/sig' caption={[]} />
    )

    expect(container.querySelector('img')).toHaveAttribute('alt', '')
    expect(container.querySelector('figcaption')).toBeNull()
  })
})
