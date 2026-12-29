import assert from 'node:assert/strict'
import test from 'node:test'

import {
  mediaPath,
  parseSiteTarget,
  resolveBlockMedia,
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
