import { afterEach, describe, expect, it, vi } from 'vitest'

import type { Block } from '../../../../lib/notion/blocks'
import { render, screen, within } from '../../../../test-utils/render'
import { BlockRenderer } from './BlockRenderer'

const t = (text: string) => [{ text }]

afterEach(() => {
  vi.restoreAllMocks()
})

describe('BlockRenderer', () => {
  it('renders headings one level below the page title', () => {
    const blocks: Block[] = [1, 2, 3, 4].map((level) => ({
      type: 'heading',
      level: level as 1 | 2 | 3 | 4,
      runs: t(`Heading ${level}`)
    }))

    render(<BlockRenderer blocks={blocks} />)

    for (const level of [1, 2, 3, 4]) {
      expect(
        screen.getByRole('heading', {
          level: level + 1,
          name: `Heading ${level}`
        })
      ).toBeVisible()
    }
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
  })

  it('renders paragraphs and skips empty ones', () => {
    const { container } = render(
      <BlockRenderer
        blocks={[
          { type: 'paragraph', runs: t('Preheat the oven.') },
          { type: 'paragraph', runs: [] }
        ]}
      />
    )

    expect(screen.getByText('Preheat the oven.')).toBeVisible()
    expect(container.querySelectorAll('p')).toHaveLength(1)
  })

  it('renders bulleted and numbered lists with nested items', () => {
    render(
      <BlockRenderer
        blocks={[
          {
            type: 'list',
            ordered: false,
            items: [
              { runs: t('Flour'), children: [] },
              { runs: t('Sugar'), children: [] }
            ]
          },
          {
            type: 'list',
            ordered: true,
            items: [
              {
                runs: t('Make the dough'),
                children: [
                  {
                    type: 'list',
                    ordered: false,
                    items: [{ runs: t('Knead 10 minutes'), children: [] }]
                  }
                ]
              },
              { runs: t('Bake'), children: [] }
            ]
          }
        ]}
      />
    )

    const lists = screen.getAllByRole('list')
    const bulleted = lists[0]!
    const numbered = lists[1]!

    expect(bulleted.tagName).toBe('UL')
    expect(within(bulleted).getAllByRole('listitem')).toHaveLength(2)
    expect(numbered.tagName).toBe('OL')

    const steps = within(numbered).getAllByRole('listitem')
    // document order: step one, its nested detail, step two
    expect(steps).toHaveLength(3)
    const nested = within(steps[0]!).getByRole('list')
    expect(within(nested).getByText('Knead 10 minutes')).toBeVisible()
    expect(within(steps[2]!).queryByText('Knead 10 minutes')).toBeNull()
    expect(within(steps[2]!).getByText('Bake')).toBeVisible()
  })

  it('renders an image with caption, a file link and a bookmark card', () => {
    render(
      <BlockRenderer
        blocks={[
          { type: 'image', src: '/media/block/i/sig', caption: t('The loaf') },
          {
            type: 'file',
            src: '/media/block/f/sig',
            name: 'menu.pdf',
            caption: []
          },
          { type: 'bookmark', url: 'https://example.com/x', caption: t('Docs') }
        ]}
      />
    )

    expect(screen.getByRole('img', { name: 'The loaf' })).toBeVisible()
    expect(screen.getByRole('link', { name: 'menu.pdf' })).toHaveAttribute(
      'href',
      '/media/block/f/sig'
    )
    expect(screen.getByRole('link', { name: /Docs/ })).toHaveAttribute(
      'href',
      'https://example.com/x'
    )
  })

  it('renders columns side by side in order, each with its own blocks', () => {
    render(
      <BlockRenderer
        blocks={[
          {
            type: 'columns',
            columns: [
              {
                ratio: 0.25,
                blocks: [{ type: 'paragraph', runs: t('Left column') }]
              },
              {
                ratio: 0.75,
                blocks: [{ type: 'paragraph', runs: t('Right column') }]
              }
            ]
          }
        ]}
      />
    )

    const left = screen.getByText('Left column')
    const right = screen.getByText('Right column')

    expect(left).toBeVisible()
    expect(
      left.compareDocumentPosition(right) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    expect(left.closest('.mantine-Grid-inner')).toBe(
      right.closest('.mantine-Grid-inner')
    )
    // Mantine writes the responsive widths into a style tag: a quarter and three quarters on wider screens
    const styles = [...document.querySelectorAll('style')]
      .map((tag) => tag.textContent)
      .join('')
    expect(styles).toContain('--col-flex-basis:calc(25% -')
    expect(styles).toContain('--col-flex-basis:calc(75% -')
  })

  it('renders a divider', () => {
    render(<BlockRenderer blocks={[{ type: 'divider' }]} />)

    expect(screen.getByRole('separator')).toBeInTheDocument()
  })

  it('renders nothing for an unsupported block and logs only its type', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const { container } = render(
      <BlockRenderer blocks={[{ type: 'unsupported', blockType: 'quote' }]} />
    )

    // no blocks to show, so no empty container either
    expect(container.querySelector('.mantine-Stack-root')).toBeNull()
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]?.join(' ')).toContain('quote')
  })

  it('never prints an odd block type raw', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    render(
      <BlockRenderer
        blocks={[{ type: 'unsupported', blockType: 'x</script><b>secret' }]}
      />
    )

    expect(warn.mock.calls[0]?.join(' ')).not.toContain('secret')
  })

  it('renders no container for an empty list, empty headings or no blocks at all', () => {
    const { container } = render(
      <BlockRenderer
        blocks={[
          { type: 'list', ordered: false, items: [] },
          { type: 'list', ordered: true, items: [] },
          { type: 'heading', level: 2, runs: [] },
          { type: 'columns', columns: [] }
        ]}
      />
    )

    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
    expect(container.querySelector('.mantine-Stack-root')).toBeNull()
    expect(container.querySelector('.mantine-Grid-root')).toBeNull()
  })

  it('leaves out an empty column and gives its space to nobody blank', () => {
    const { container } = render(
      <BlockRenderer
        blocks={[
          {
            type: 'columns',
            columns: [
              { ratio: 0.5, blocks: [{ type: 'paragraph', runs: [] }] },
              { ratio: 0.5, blocks: [{ type: 'paragraph', runs: t('Only') }] }
            ]
          }
        ]}
      />
    )

    expect(screen.getByText('Only')).toBeVisible()
    expect(container.querySelectorAll('.mantine-Grid-col')).toHaveLength(1)
  })

  it('renders nothing for columns whose columns are all empty', () => {
    const { container } = render(
      <BlockRenderer
        blocks={[
          {
            type: 'columns',
            columns: [
              { ratio: 0.5, blocks: [] },
              {
                ratio: 0.5,
                blocks: [{ type: 'unsupported', blockType: 'quote' }]
              }
            ]
          }
        ]}
      />
    )

    expect(container.querySelector('.mantine-Grid-root')).toBeNull()
  })

  it('still logs an unsupported block inside a column', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    render(
      <BlockRenderer
        blocks={[
          {
            type: 'columns',
            columns: [
              {
                ratio: 1,
                blocks: [{ type: 'unsupported', blockType: 'quote' }]
              }
            ]
          }
        ]}
      />
    )

    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]?.join(' ')).toContain('quote')
  })

  it('gives every heading a unique, stable id, repeats numbered, columns included', () => {
    render(
      <BlockRenderer
        blocks={[
          { type: 'heading', level: 1, runs: [{ text: 'Overview' }] },
          { type: 'heading', level: 2, runs: [{ text: 'Overview' }] },
          {
            type: 'columns',
            columns: [
              {
                ratio: 1,
                blocks: [
                  { type: 'heading', level: 2, runs: [{ text: 'In a column' }] }
                ]
              }
            ]
          },
          { type: 'heading', level: 3, runs: [{ text: 'Main' }] }
        ]}
      />
    )

    expect(
      screen.getAllByRole('heading').map((h) => [h.tagName, h.id])
    ).toEqual([
      ['H2', 'overview'],
      ['H3', 'overview-2'],
      ['H3', 'in-a-column'],
      ['H4', 'main-2']
    ])
  })
})
