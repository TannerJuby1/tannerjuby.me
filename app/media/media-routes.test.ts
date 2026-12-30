import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { coverPath, signMedia } from '../../lib/notion/media'

// Only the boundaries are faked: the Notion client and the network. The route
// files, signature check and response code are the real ones.

const notion = vi.hoisted(() => ({
  retrieve: vi.fn<(args: { block_id: string }) => Promise<unknown>>(),
  pageRetrieve: vi.fn<(args: { page_id: string }) => Promise<unknown>>(),
  dataSourceRetrieve: vi.fn<() => Promise<unknown>>(),
  dataSourceQuery: vi.fn<() => Promise<unknown>>()
}))

vi.mock('../../lib/notion/data.ts', () => ({
  getClient: () => ({
    blocks: { retrieve: notion.retrieve },
    pages: { retrieve: notion.pageRetrieve },
    dataSources: {
      retrieve: notion.dataSourceRetrieve,
      query: notion.dataSourceQuery
    }
  })
}))

import { GET as getBlock } from './block/[id]/[sig]/route'
import { GET as getCover } from './page/[id]/[sig]/route'
import { GET as getSite } from './site/[...target]/route'

const token = 'test-token-not-real'
const host = 'https://prod-files-secure.s3.us-west-2.amazonaws.com'
const blockId = '1f0e8a64-1111-4222-8333-444455556666'
const png = new Uint8Array([137, 80, 78, 71, 1, 2, 3])

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  process.env.NOTION_TOKEN = token
  vi.stubGlobal('fetch', fetchMock)
  // a fresh Response per call: a body can only be read once
  fetchMock.mockImplementation(
    async () => new Response(png, { headers: { 'Content-Type': 'image/png' } })
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
  delete process.env.NOTION_TOKEN
})

const request = new Request('http://localhost/media')
const blockParams = (id: string, sig: string) => ({
  params: Promise.resolve({ id, sig })
})
const siteParams = (...target: string[]) => ({
  params: Promise.resolve({ target })
})

const imageBlock = {
  object: 'block',
  type: 'image',
  image: {
    type: 'file',
    file: { url: `${host}/bucket/fresh.png?sig=1` },
    caption: []
  }
}

describe('GET /media/block/[id]/[sig]', () => {
  it('answers 404 for a bad signature without asking Notion or the network', async () => {
    // a real, servable block sits behind the id, so only the signature stops it
    notion.retrieve.mockResolvedValue(imageBlock)

    const response = await getBlock(request, blockParams(blockId, 'deadbeef'))

    expect(response.status).toBe(404)
    expect(await response.text()).toBe('')
    expect(notion.retrieve).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('serves the image bytes for a valid signature', async () => {
    notion.retrieve.mockResolvedValue(imageBlock)

    const response = await getBlock(
      request,
      blockParams(blockId, signMedia(blockId, token))
    )

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('image/png')
    expect(response.headers.get('Cache-Control')).toBe(
      'public, max-age=300, s-maxage=300'
    )
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(png)
    expect(notion.retrieve).toHaveBeenCalledExactlyOnceWith({
      block_id: blockId
    })
    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${host}/bucket/fresh.png?sig=1`)
  })

  it('answers 404 for a signed id that is not an image or file block', async () => {
    notion.retrieve.mockResolvedValue({
      object: 'block',
      type: 'paragraph',
      paragraph: { rich_text: [] }
    })

    const response = await getBlock(
      request,
      blockParams(blockId, signMedia(blockId, token))
    )

    expect(response.status).toBe(404)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('answers a bare 502 when the file cannot be fetched, without the URL', async () => {
    notion.retrieve.mockResolvedValue(imageBlock)
    fetchMock.mockRejectedValue(
      new Error(`connect failed for ${host}/bucket/fresh.png?sig=1`)
    )

    const response = await getBlock(
      request,
      blockParams(blockId, signMedia(blockId, token))
    )

    expect(response.status).toBe(502)
    expect(await response.text()).toBe('')
    expect([...response.headers.values()].join(' ')).not.toContain('fresh.png')
  })
})

const file = (name: string) => ({
  name,
  type: 'file',
  file: { url: `${host}/bucket/${name}?sig=1` }
})

describe('GET /media/site/[...target]', () => {
  beforeEach(() => {
    notion.dataSourceRetrieve.mockResolvedValue({
      object: 'data_source',
      title: [],
      properties: { Name: {}, Avatar: {}, 'Hero Images': {} }
    })
    notion.dataSourceQuery.mockResolvedValue({
      object: 'list',
      has_more: false,
      next_cursor: null,
      results: [
        {
          object: 'page',
          id: 'site',
          url: 'https://notion.test/site',
          created_time: '2026-01-01T00:00:00.000Z',
          last_edited_time: '2026-01-01T00:00:00.000Z',
          cover: null,
          icon: null,
          properties: {
            Name: { type: 'title', title: [{ plain_text: 'Site' }] },
            Avatar: { type: 'files', files: [file('me.jpg')] },
            'Hero Images': {
              type: 'files',
              files: [file('a.jpg'), file('b.jpg')]
            }
          }
        }
      ]
    })
  })

  it('serves the avatar and a hero image by index', async () => {
    const avatar = await getSite(request, siteParams('avatar'))
    const hero = await getSite(request, siteParams('hero', '1'))

    expect(avatar.status).toBe(200)
    expect(hero.status).toBe(200)
    expect(fetchMock.mock.calls.map((call) => call[0])).toEqual([
      `${host}/bucket/me.jpg?sig=1`,
      `${host}/bucket/b.jpg?sig=1`
    ])
  })

  it('answers 404 for an out-of-range hero index without fetching a file', async () => {
    const response = await getSite(request, siteParams('hero', '2'))

    expect(response.status).toBe(404)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([['abc'], ['1.5'], ['-1'], ['01'], ['1e0'], ['../x']])(
    'answers 404 for the hero index %s without any Notion request',
    async (index) => {
      const response = await getSite(request, siteParams('hero', index))

      expect(response.status).toBe(404)
      expect(notion.dataSourceRetrieve).not.toHaveBeenCalled()
      expect(notion.dataSourceQuery).not.toHaveBeenCalled()
      expect(fetchMock).not.toHaveBeenCalled()
    }
  )

  it('answers 404 for an unknown target', async () => {
    const response = await getSite(request, siteParams('secrets'))

    expect(response.status).toBe(404)
    expect(notion.dataSourceQuery).not.toHaveBeenCalled()
  })
})

describe('GET /media/page/[id]/[sig]', () => {
  const sigOf = (id: string) => coverPath(id, token).split('/')[4]!
  const cover = {
    object: 'page',
    cover: { type: 'file', file: { url: `${host}/bucket/cover.png?sig=1` } }
  }

  it('answers 404 for a bad signature without asking Notion or the network', async () => {
    notion.pageRetrieve.mockResolvedValue(cover)

    const response = await getCover(request, blockParams(blockId, 'deadbeef'))

    expect(response.status).toBe(404)
    expect(await response.text()).toBe('')
    expect(notion.pageRetrieve).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([
    ['abc'],
    ['../x'],
    [`${blockId}0`],
    ['zz0e8a64-1111-4222-8333-444455556666']
  ])(
    'answers 404 for the malformed id %s even with a genuine signature, with no Notion call or fetch',
    async (id) => {
      notion.pageRetrieve.mockResolvedValue(cover)

      const response = await getCover(request, blockParams(id, sigOf(id)))

      expect(response.status).toBe(404)
      expect(notion.pageRetrieve).not.toHaveBeenCalled()
      expect(fetchMock).not.toHaveBeenCalled()
    }
  )

  it('serves the cover image bytes for a valid signature', async () => {
    notion.pageRetrieve.mockResolvedValue(cover)

    const response = await getCover(
      request,
      blockParams(blockId, sigOf(blockId))
    )

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('image/png')
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(png)
    expect(notion.pageRetrieve).toHaveBeenCalledExactlyOnceWith({
      page_id: blockId
    })
    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${host}/bucket/cover.png?sig=1`)
  })

  it('answers 404 for an external cover and for no cover, fetching nothing', async () => {
    notion.pageRetrieve.mockResolvedValueOnce({
      object: 'page',
      cover: { type: 'external', external: { url: 'https://x.test/c.jpg' } }
    })
    const external = await getCover(
      request,
      blockParams(blockId, sigOf(blockId))
    )

    notion.pageRetrieve.mockResolvedValueOnce({ object: 'page', cover: null })
    const none = await getCover(request, blockParams(blockId, sigOf(blockId)))

    expect(external.status).toBe(404)
    expect(none.status).toBe(404)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects a block signature as a cover signature, asking neither Notion nor the network', async () => {
    notion.pageRetrieve.mockResolvedValue(cover)

    const response = await getCover(
      request,
      blockParams(blockId, signMedia(blockId, token))
    )

    expect(response.status).toBe(404)
    expect(notion.pageRetrieve).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects a cover signature on the block route, asking neither Notion nor the network', async () => {
    notion.retrieve.mockResolvedValue(imageBlock)

    const response = await getBlock(
      request,
      blockParams(blockId, sigOf(blockId))
    )

    expect(response.status).toBe(404)
    expect(notion.retrieve).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  // The cover goes through the same bounded fetch as every media route.
  it('refuses a cover on a host that is not allowed, without fetching it', async () => {
    notion.pageRetrieve.mockResolvedValue({
      object: 'page',
      cover: { type: 'file', file: { url: 'https://evil.example/cover.png' } }
    })

    const response = await getCover(
      request,
      blockParams(blockId, sigOf(blockId))
    )

    expect(response.status).toBe(404)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('does not follow a redirect to another address', async () => {
    notion.pageRetrieve.mockResolvedValue(cover)
    fetchMock.mockResolvedValue(
      new Response(null, {
        status: 302,
        headers: { Location: 'http://169.254.169.254/' }
      })
    )

    const response = await getCover(
      request,
      blockParams(blockId, sigOf(blockId))
    )

    expect(response.status).toBe(502)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ redirect: 'manual' })
  })

  it('refuses a cover that declares it is over the size cap', async () => {
    notion.pageRetrieve.mockResolvedValue(cover)
    fetchMock.mockResolvedValue(
      new Response(png, {
        headers: { 'Content-Type': 'image/png', 'Content-Length': '99999999' }
      })
    )

    const response = await getCover(
      request,
      blockParams(blockId, sigOf(blockId))
    )

    expect(response.status).toBe(502)
  })

  it('serves a non-image cover as a download, never inline', async () => {
    notion.pageRetrieve.mockResolvedValue(cover)
    fetchMock.mockResolvedValue(
      new Response('<script>1</script>', {
        headers: { 'Content-Type': 'text/html' }
      })
    )

    const response = await getCover(
      request,
      blockParams(blockId, sigOf(blockId))
    )

    expect(response.headers.get('Content-Type')).toBe(
      'application/octet-stream'
    )
    expect(response.headers.get('Content-Disposition')).toBe('attachment')
  })
})
