import { describe, expect, it } from 'vitest'

import { render, screen } from '../../../../test-utils/render'
import { RichText } from './RichText'

describe('RichText', () => {
  it('shows plain text and formatted runs with their formatting', () => {
    const { container } = render(
      <RichText
        runs={[
          { text: 'Mix ' },
          { text: 'well', bold: true },
          { text: ' then ' },
          { text: 'rest', italic: true },
          { text: ' at ' },
          { text: '350F', code: true }
        ]}
      />
    )

    expect(container).toHaveTextContent('Mix well then rest at 350F')
    expect(screen.getByText('well')).toHaveStyle({ fontWeight: '700' })
    expect(screen.getByText('rest')).toHaveStyle({ fontStyle: 'italic' })
    expect(screen.getByText('350F').tagName).toBe('CODE')
  })

  it('opens links in a new tab without leaking the opener', () => {
    render(
      <RichText
        runs={[{ text: 'the source', href: 'https://example.com/a' }]}
      />
    )

    const link = screen.getByRole('link', { name: 'the source' })

    expect(link).toHaveAttribute('href', 'https://example.com/a')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('keeps bold and a link together', () => {
    render(
      <RichText runs={[{ text: 'both', bold: true, href: 'https://e.com' }]} />
    )

    expect(screen.getByRole('link', { name: 'both' })).toHaveStyle({
      fontWeight: '700'
    })
  })

  it('shows links in the cyan link colour', () => {
    render(
      <RichText
        runs={[{ text: 'the source', href: 'https://example.com/a' }]}
      />
    )

    expect(screen.getByRole('link', { name: 'the source' }).style.color).toBe(
      'var(--mantine-color-cyan-text)'
    )
  })
})
