import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { render } from '../../../../test-utils/render'
import { EmojiTile } from './EmojiTile'

describe('EmojiTile', () => {
  it('shows the emoji as a decorative tile in its slug colour', () => {
    const { container } = render(
      <EmojiTile slug='atomic-components' emoji='🍝' />
    )
    const tile = container.querySelector<HTMLElement>('[data-emoji-tile]')!

    expect(tile).toHaveTextContent('🍝')
    expect(tile).toHaveAttribute('aria-hidden', 'true')
    // 'atomic-components' hashes to tone 1 (see lib/covers tests)
    expect(tile).toHaveAttribute('data-tone', '1')
  })

  it('is a rounded square coloured from the four theme tile colours', () => {
    const scss = readFileSync(
      'components/shared/primitives/EmojiTile/EmojiTile.module.scss',
      'utf8'
    )

    expect(scss).toMatch(/border-radius:/)
    expect(scss).toMatch(/var\(--cover-#\{\$i\}-bg\)/)
  })
})
