import assert from 'node:assert/strict'
import test from 'node:test'

import {
  coverPath,
  mediaPath,
  parseSiteTarget,
  resolveBlockMedia,
  resolvePageCover,
  resolveSiteMedia,
  signMedia,
  verifyMedia
} from './media.ts'

// Clearly fake values; the real token never appears in tests.
const token = 'test-token-not-real'
const blockId = '1f0e8a64-1111-4222-8333-444455556666'

test('a signature verifies for its own block id and token only', () => {
  const sig = signMedia(blockId, token)

  assert.match(sig, /^[0-9a-f]{64}$/)
  assert.equal(verifyMedia(blockId, sig, token), true)
  assert.equal(
    verifyMedia('1f0e8a64-1111-4222-8333-444455557777', sig, token),
    false
  )
  assert.equal(verifyMedia(blockId, sig, 'another-token'), false)
})

test('tampered, truncated, empty and over-long signatures fail', () => {
  const sig = signMedia(blockId, token)
  const flipped = `${sig.slice(0, -1)}${sig.endsWith('0') ? '1' : '0'}`

  assert.equal(verifyMedia(blockId, flipped, token), false)
  assert.equal(verifyMedia(blockId, sig.slice(0, 32), token), false)
  assert.equal(verifyMedia(blockId, '', token), false)
  assert.equal(verifyMedia(blockId, `${sig}00`, token), false)
  assert.equal(verifyMedia(blockId, sig.toUpperCase(), token), false)
})

test('the signature is not the plain HMAC of the id under the token', async () => {
  const { createHmac } = await import('node:crypto')
  const naive = createHmac('sha256', token).update(blockId).digest('hex')

  assert.notEqual(signMedia(blockId, token), naive)
})

test('mediaPath builds the stable path and never contains the token', () => {
  const path = mediaPath(blockId, token)

  assert.equal(path, `/media/block/${blockId}/${signMedia(blockId, token)}`)
  assert.ok(!path.includes(token))
})

function fakeClient(blocks: Record<string, unknown>) {
  const calls: string[] = []
  const client = {
    blocks: {
      retrieve: async ({ block_id }: { block_id: string }) => {
        calls.push(block_id)
        const found = blocks[block_id]
        if (!found) {
          throw Object.assign(new Error('not found'), {
            code: 'object_not_found'
          })
        }
        return found
      }
    }
  }
  return { client: client as never, calls }
}

const imageBlock = {
  object: 'block',
  type: 'image',
  image: {
    type: 'file',
    file: { url: 'https://files.example/fresh?sig=1' },
    caption: []
  }
}

test('a valid signature on an image block resolves to its fresh URL', async () => {
  const { client, calls } = fakeClient({ [blockId]: imageBlock })

  const result = await resolveBlockMedia(
    client,
    blockId,
    signMedia(blockId, token),
    token
  )

  assert.deepEqual(result, { url: 'https://files.example/fresh?sig=1' })
  assert.deepEqual(calls, [blockId])
})

test('file blocks and external images resolve too', async () => {
  const { client } = fakeClient({
    f: {
      object: 'block',
      type: 'file',
      file: { type: 'file', file: { url: 'https://files.example/f' } }
    },
    e: {
      object: 'block',
      type: 'image',
      image: {
        type: 'external',
        external: { url: 'https://cdn.example/e.png' }
      }
    }
  })

  assert.deepEqual(
    await resolveBlockMedia(client, 'f', signMedia('f', token), token),
    {
      url: 'https://files.example/f'
    }
  )
  assert.deepEqual(
    await resolveBlockMedia(client, 'e', signMedia('e', token), token),
    {
      url: 'https://cdn.example/e.png'
    }
  )
})

test('a bad signature is rejected before any Notion call', async () => {
  const { client, calls } = fakeClient({ [blockId]: imageBlock })

  const result = await resolveBlockMedia(client, blockId, 'deadbeef', token)

  assert.equal(result, undefined)
  assert.equal(calls.length, 0)
})

test('only image and file blocks are served, even with a valid signature', async () => {
  const { client } = fakeClient({
    para: {
      object: 'block',
      type: 'paragraph',
      paragraph: { rich_text: [] }
    }
  })

  assert.equal(
    await resolveBlockMedia(client, 'para', signMedia('para', token), token),
    undefined
  )
})

test('a block Notion cannot find resolves to nothing instead of throwing', async () => {
  const { client } = fakeClient({})

  assert.equal(
    await resolveBlockMedia(client, 'gone', signMedia('gone', token), token),
    undefined
  )
})

test('an unexpected Notion failure is not swallowed', async () => {
  const client = {
    blocks: {
      retrieve: async () => {
        throw Object.assign(new Error('rate limited'), { code: 'rate_limited' })
      }
    }
  }

  await assert.rejects(
    resolveBlockMedia(client as never, 'x', signMedia('x', token), token),
    /rate limited/
  )
})

const settings = {
  avatar: {
    name: 'me.jpg',
    url: 'https://files.example/avatar',
    isExternal: false
  },
  heroImages: [
    { name: 'a.jpg', url: 'https://files.example/h0', isExternal: false },
    { name: 'b.jpg', url: 'https://files.example/h1', isExternal: false }
  ]
}

test('site media resolves the avatar and each hero image by index', () => {
  assert.deepEqual(resolveSiteMedia(settings, ['avatar']), {
    url: 'https://files.example/avatar'
  })
  assert.deepEqual(resolveSiteMedia(settings, ['hero', '1']), {
    url: 'https://files.example/h1'
  })
})

test('site media rejects out-of-range, non-integer and unknown targets', () => {
  for (const segments of [
    ['hero', '2'],
    ['hero', '-1'],
    ['hero', '1.5'],
    ['hero', '1e0'],
    ['hero', ' 1'],
    ['hero', '01'],
    ['hero', 'abc'],
    ['hero'],
    ['avatar', 'x'],
    ['secrets'],
    []
  ]) {
    assert.equal(
      resolveSiteMedia(settings, segments),
      undefined,
      segments.join('/')
    )
  }
  assert.equal(resolveSiteMedia({ heroImages: [] }, ['avatar']), undefined)
})

test('the site target shape is checked before any Notion read', () => {
  assert.deepEqual(parseSiteTarget(['avatar']), { kind: 'avatar' })
  assert.deepEqual(parseSiteTarget(['hero', '12']), { kind: 'hero', index: 12 })
  assert.equal(parseSiteTarget(['hero', '../x']), undefined)
  assert.equal(parseSiteTarget(['hero', '1', 'extra']), undefined)
})

// ---- page covers: /media/page/<id>/<sig> ----

test('coverPath builds the stable path, never contains the token, and is not a block signature', () => {
  const path = coverPath(blockId, token)
  const [, , , id, sig] = path.split('/')

  assert.match(path, /^\/media\/page\/[0-9a-f-]+\/[0-9a-f]{64}$/)
  assert.equal(id, blockId)
  assert.ok(!path.includes(token))
  // the block route's signature for the same id must not open a cover
  assert.notEqual(sig, signMedia(blockId, token))
})

function fakePages(pages: Record<string, unknown>) {
  const calls: string[] = []
  const client = {
    pages: {
      retrieve: async ({ page_id }: { page_id: string }) => {
        calls.push(page_id)
        const found = pages[page_id]
        if (!found) {
          throw Object.assign(new Error('not found'), {
            code: 'object_not_found'
          })
        }
        return found
      }
    }
  }
  return { client: client as never, calls }
}

const coverSig = (id: string) => coverPath(id, token).split('/')[4]!

test('a valid cover signature resolves a Notion-hosted cover to its fresh URL', async () => {
  const { client, calls } = fakePages({
    [blockId]: {
      object: 'page',
      cover: {
        type: 'file',
        file: { url: 'https://files.example/cover?sig=1' }
      }
    }
  })

  assert.deepEqual(
    await resolvePageCover(client, blockId, coverSig(blockId), token),
    { url: 'https://files.example/cover?sig=1' }
  )
  assert.deepEqual(calls, [blockId])
})

test('a bad cover signature, including a block signature, is rejected before any Notion call', async () => {
  const { client, calls } = fakePages({
    [blockId]: {
      object: 'page',
      cover: { type: 'file', file: { url: 'https://files.example/c' } }
    }
  })

  assert.equal(
    await resolvePageCover(client, blockId, 'deadbeef', token),
    undefined
  )
  assert.equal(
    await resolvePageCover(client, blockId, signMedia(blockId, token), token),
    undefined
  )
  assert.equal(calls.length, 0)
})

const hostedCover = (url: string) => ({
  name: 'c.webp',
  type: 'file',
  file: { url }
})

test('the Cover image property wins over the page cover, and only a Notion-hosted file is served', async () => {
  const { client } = fakePages({
    [blockId]: {
      object: 'page',
      cover: {
        type: 'file',
        file: { url: 'https://files.example/page-cover' }
      },
      properties: {
        'Cover image': {
          type: 'files',
          files: [
            {
              name: 'elsewhere.jpg',
              type: 'external',
              external: { url: 'https://x.test/c.jpg' }
            },
            hostedCover('https://files.example/property-cover')
          ]
        }
      }
    }
  })

  assert.deepEqual(
    await resolvePageCover(client, blockId, coverSig(blockId), token),
    { url: 'https://files.example/property-cover' }
  )
})

test('an empty or linked-only Cover image falls back to the page cover; with neither, nothing is served', async () => {
  const linkedOnly = {
    type: 'files',
    files: [
      {
        name: 'elsewhere.jpg',
        type: 'external',
        external: { url: 'https://x.test/c.jpg' }
      }
    ]
  }
  const withPageCover = (property: unknown) => ({
    object: 'page',
    cover: { type: 'file', file: { url: 'https://files.example/page-cover' } },
    properties: { 'Cover image': property }
  })
  const noCover = (property: unknown) => ({
    object: 'page',
    cover: null,
    properties: { 'Cover image': property }
  })
  const a = '5d0e8a64-1111-4222-8333-444455556666'
  const b = '6e0e8a64-1111-4222-8333-444455556666'
  const c = '7f0e8a64-1111-4222-8333-444455556666'
  const { client } = fakePages({
    [a]: withPageCover({ type: 'files', files: [] }),
    [b]: withPageCover(linkedOnly),
    [c]: noCover(linkedOnly)
  })

  assert.deepEqual(await resolvePageCover(client, a, coverSig(a), token), {
    url: 'https://files.example/page-cover'
  })
  assert.deepEqual(await resolvePageCover(client, b, coverSig(b), token), {
    url: 'https://files.example/page-cover'
  })
  assert.equal(await resolvePageCover(client, c, coverSig(c), token), undefined)
})

const extId = '2a0e8a64111142228333444455556666'
const noneId = '3b0e8a64-1111-4222-8333-444455556666'
const goneId = '4c0e8a64-1111-4222-8333-444455556666'

test('an external cover, no cover and an unknown page all give nothing', async () => {
  const { client } = fakePages({
    [extId]: {
      object: 'page',
      cover: { type: 'external', external: { url: 'https://x.test/c.jpg' } }
    },
    [noneId]: { object: 'page', cover: null }
  })

  assert.equal(
    await resolvePageCover(client, extId, coverSig(extId), token),
    undefined
  )
  assert.equal(
    await resolvePageCover(client, noneId, coverSig(noneId), token),
    undefined
  )
  assert.equal(
    await resolvePageCover(client, goneId, coverSig(goneId), token),
    undefined
  )
})

test('a malformed page id is refused before the signature check and any Notion call, even when the signature is genuine', async () => {
  const { client, calls } = fakePages({})

  for (const id of [
    'abc',
    '',
    '../secrets',
    `${blockId}0`,
    blockId.slice(0, -1),
    blockId.replace('1f', 'zz'),
    `${blockId}/x`,
    '1f0e8a641111422283334444555566?',
    ' 1f0e8a64-1111-4222-8333-444455556666'
  ]) {
    assert.equal(
      await resolvePageCover(client, id, coverSig(id), token),
      undefined,
      id
    )
  }
  assert.equal(calls.length, 0)
})

test('dashed and undashed 32-hex ids both pass the shape check', async () => {
  const undashed = blockId.replaceAll('-', '')
  const { client, calls } = fakePages({})

  await resolvePageCover(client, blockId, coverSig(blockId), token)
  await resolvePageCover(client, undashed, coverSig(undashed), token)

  assert.deepEqual(calls, [blockId, undashed])
})
