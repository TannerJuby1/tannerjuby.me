import assert from 'node:assert/strict'
import test from 'node:test'

import { fetchPageBody, mapBlocks } from './blocks.ts'

// Shapes copied from real API responses (Notion-Version 2026-12-01).
const run = (
  content: string,
  annotations: Record<string, unknown> = {},
  href: string | null = null
) => ({
  type: 'text',
  text: { content, link: href ? { url: href } : null },
  annotations: {
    bold: false,
    italic: false,
    strikethrough: false,
    underline: false,
    code: false,
    color: 'default',
    ...annotations
  },
  plain_text: content,
  href
})

const block = (
  id: string,
  type: string,
  payload: Record<string, unknown>,
  extra: Record<string, unknown> = {}
) => ({
  object: 'block',
  id,
  type,
  has_children: false,
  [type]: payload,
  ...extra
})

const text = (...runs: ReturnType<typeof run>[]) => ({ rich_text: runs })
const src = (id: string) => `/media/block/${id}/sig`

test('maps headings with their level and rich text runs with their formatting', () => {
  const blocks = mapBlocks(
    [
      block('h2', 'heading_2', text(run('Steps'))),
      block(
        'p1',
        'paragraph',
        text(
          run('Mix '),
          run('well', { bold: true }),
          run(' and '),
          run('fold', { italic: true, underline: true }),
          run(' at '),
          run('350F', { code: true }),
          run(' see '),
          run('this', {}, 'https://example.com/a')
        )
      )
    ] as never,
    src
  )

  assert.deepEqual(blocks, [
    { type: 'heading', level: 2, runs: [{ text: 'Steps' }] },
    {
      type: 'paragraph',
      runs: [
        { text: 'Mix ' },
        { text: 'well', bold: true },
        { text: ' and ' },
        { text: 'fold', italic: true, underline: true },
        { text: ' at ' },
        { text: '350F', code: true },
        { text: ' see ' },
        { text: 'this', href: 'https://example.com/a' }
      ]
    }
  ])
})

test('groups consecutive list items into one list per kind and nests children', () => {
  const nested = block('n1', 'numbered_list_item', text(run('Step one')), {
    has_children: true,
    children: [
      block('n1a', 'bulleted_list_item', text(run('detail a'))),
      block('n1b', 'bulleted_list_item', text(run('detail b')))
    ]
  })

  const blocks = mapBlocks(
    [
      block('b1', 'bulleted_list_item', text(run('Flour'))),
      block('b2', 'bulleted_list_item', text(run('Sugar'))),
      nested,
      block('n2', 'numbered_list_item', text(run('Step two'))),
      block('p', 'paragraph', text(run('Break'))),
      block('b3', 'bulleted_list_item', text(run('Again')))
    ] as never,
    src
  )

  assert.deepEqual(blocks, [
    {
      type: 'list',
      ordered: false,
      items: [
        { runs: [{ text: 'Flour' }], children: [] },
        { runs: [{ text: 'Sugar' }], children: [] }
      ]
    },
    {
      type: 'list',
      ordered: true,
      items: [
        {
          runs: [{ text: 'Step one' }],
          children: [
            {
              type: 'list',
              ordered: false,
              items: [
                { runs: [{ text: 'detail a' }], children: [] },
                { runs: [{ text: 'detail b' }], children: [] }
              ]
            }
          ]
        },
        { runs: [{ text: 'Step two' }], children: [] }
      ]
    },
    { type: 'paragraph', runs: [{ text: 'Break' }] },
    {
      type: 'list',
      ordered: false,
      items: [{ runs: [{ text: 'Again' }], children: [] }]
    }
  ])
})

test('maps images, files and bookmarks to stable paths and keeps captions', () => {
  const blocks = mapBlocks(
    [
      block('img1', 'image', {
        type: 'file',
        file: {
          url: 'https://prod-files-secure.example/signed?X-Amz-Signature=abc',
          expiry_time: '2026-12-29T10:00:00.000Z'
        },
        caption: [run('A loaf of bread')]
      }),
      block('img2', 'image', {
        type: 'file',
        file: { url: 'https://prod-files-secure.example/other?X-Amz-x=1' },
        caption: []
      }),
      block('file1', 'file', {
        type: 'file',
        file: { url: 'https://prod-files-secure.example/menu.pdf?X-Amz-x=1' },
        caption: [],
        name: 'menu.pdf'
      }),
      block('bm1', 'bookmark', {
        url: 'https://example.com/post',
        caption: [run('Read the write-up')]
      })
    ] as never,
    src
  )

  assert.deepEqual(blocks, [
    {
      type: 'image',
      src: '/media/block/img1/sig',
      caption: [{ text: 'A loaf of bread' }]
    },
    { type: 'image', src: '/media/block/img2/sig', caption: [] },
    {
      type: 'file',
      src: '/media/block/file1/sig',
      name: 'menu.pdf',
      caption: []
    },
    {
      type: 'bookmark',
      url: 'https://example.com/post',
      caption: [{ text: 'Read the write-up' }]
    }
  ])
  // No signed URL may survive mapping: this data is cached.
  assert.ok(!JSON.stringify(blocks).includes('X-Amz'))
})

test('maps columns with their width ratios, defaulting to equal widths', () => {
  const column = (id: string, ratio: number | undefined, text_: string) =>
    block(id, 'column', ratio === undefined ? {} : { width_ratio: ratio }, {
      has_children: true,
      children: [block(`${id}p`, 'paragraph', text(run(text_)))]
    })

  const blocks = mapBlocks(
    [
      block(
        'cl',
        'column_list',
        {},
        {
          has_children: true,
          children: [column('c1', 0.25, 'Left'), column('c2', 0.75, 'Right')]
        }
      ),
      block(
        'cl2',
        'column_list',
        {},
        {
          has_children: true,
          children: [column('c3', undefined, 'A'), column('c4', undefined, 'B')]
        }
      )
    ] as never,
    src
  )

  assert.deepEqual(blocks, [
    {
      type: 'columns',
      columns: [
        {
          ratio: 0.25,
          blocks: [{ type: 'paragraph', runs: [{ text: 'Left' }] }]
        },
        {
          ratio: 0.75,
          blocks: [{ type: 'paragraph', runs: [{ text: 'Right' }] }]
        }
      ]
    },
    {
      type: 'columns',
      columns: [
        { ratio: 0.5, blocks: [{ type: 'paragraph', runs: [{ text: 'A' }] }] },
        { ratio: 0.5, blocks: [{ type: 'paragraph', runs: [{ text: 'B' }] }] }
      ]
    }
  ])
})

test('maps dividers and keeps anything else as an unsupported block with its type', () => {
  const blocks = mapBlocks(
    [
      block('d', 'divider', {}),
      block('q', 'quote', text(run('secret words')))
    ] as never,
    src
  )

  assert.deepEqual(blocks[0], { type: 'divider' })
  assert.equal(blocks[1]?.type, 'unsupported')
  assert.equal((blocks[1] as { blockType: string }).blockType, 'quote')
})

test('fetchPageBody reads every page of children and nested children', async () => {
  const calls: Array<{ block_id: string; start_cursor?: string }> = []
  const children: Record<string, unknown[][]> = {
    page: [
      [block('a', 'paragraph', text(run('one')))],
      [
        block('list', 'numbered_list_item', text(run('two')), {
          has_children: true
        })
      ]
    ],
    list: [[block('sub', 'bulleted_list_item', text(run('nested')))]]
  }

  const client = {
    blocks: {
      children: {
        list: async (args: { block_id: string; start_cursor?: string }) => {
          calls.push(args)
          const pages = children[args.block_id] ?? [[]]
          const index = args.start_cursor ? 1 : 0
          return {
            object: 'list',
            results: pages[index] ?? [],
            has_more: index + 1 < pages.length,
            next_cursor: index + 1 < pages.length ? 'next' : null
          }
        }
      }
    }
  }

  const raw = await fetchPageBody(client as never, 'page')
  const mapped = mapBlocks(raw, src)

  assert.deepEqual(mapped, [
    { type: 'paragraph', runs: [{ text: 'one' }] },
    {
      type: 'list',
      ordered: true,
      items: [
        {
          runs: [{ text: 'two' }],
          children: [
            {
              type: 'list',
              ordered: false,
              items: [{ runs: [{ text: 'nested' }], children: [] }]
            }
          ]
        }
      ]
    }
  ])
  assert.deepEqual(
    calls.map((call) => call.block_id),
    ['page', 'page', 'list']
  )
})

test('links with an unsafe scheme lose their link, and an unsafe bookmark becomes unsupported', () => {
  const blocks = mapBlocks(
    [
      block(
        'p',
        'paragraph',
        text(
          run('bad', {}, 'javascript:alert(1)'),
          run('mail', {}, 'mailto:hi@example.com'),
          run('web', {}, 'https://example.com')
        )
      ),
      block('bm', 'bookmark', { url: 'javascript:alert(1)', caption: [] })
    ] as never,
    src
  )

  assert.deepEqual(blocks, [
    {
      type: 'paragraph',
      runs: [
        { text: 'bad' },
        { text: 'mail', href: 'mailto:hi@example.com' },
        { text: 'web', href: 'https://example.com' }
      ]
    },
    { type: 'unsupported', blockType: 'bookmark' }
  ])
})
