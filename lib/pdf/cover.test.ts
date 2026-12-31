import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import test from 'node:test'

import { fetchCover, prepareCover } from './cover.ts'

// the project's pattern for sharp in tests (see lib/topo/displace.test.ts)
const sharp = createRequire(import.meta.url)('sharp')

// A photo with camera and GPS tags written into it, as a phone would.
async function photoWithTags(width: number, height: number) {
  return sharp({
    create: { width, height, channels: 3, background: '#a33' }
  })
    .withExif({
      IFD0: { Make: 'PhoneCo', Copyright: 'secret-owner' },
      IFD3: {
        GPSLatitudeRef: 'N',
        GPSLatitude: '44/1 5/1 0/1',
        GPSLongitudeRef: 'W',
        GPSLongitude: '103/1 13/1 0/1'
      }
    })
    .jpeg()
    .toBuffer()
}

const contains = (bytes: Uint8Array, text: string) =>
  Buffer.from(bytes).includes(Buffer.from(text))

test('the fixture really carries Exif and GPS tags', async () => {
  const photo = await photoWithTags(1600, 1200)

  assert.ok(contains(photo, 'Exif'))
  assert.ok(contains(photo, 'GPS') || (await sharp(photo).metadata()).exif)
  assert.ok(contains(photo, 'PhoneCo'))
})

test('prepareCover downscales to at most the width, as a JPEG', async () => {
  const { data, format } = await prepareCover(
    await photoWithTags(1600, 1200),
    600
  )
  const meta = await sharp(data).metadata()

  assert.equal(format, 'jpg')
  assert.equal(meta.format, 'jpeg')
  assert.equal(meta.width, 600)
  assert.equal(meta.height, 450)
})

test('prepareCover never enlarges a small photo', async () => {
  const { data } = await prepareCover(await photoWithTags(300, 200), 600)

  assert.equal((await sharp(data).metadata()).width, 300)
})

test('prepareCover leaves no Exif, GPS, ICC, XMP or IPTC behind', async () => {
  const { data } = await prepareCover(await photoWithTags(1600, 1200), 600)
  const meta = await sharp(data).metadata()

  assert.equal(meta.exif, undefined)
  assert.equal(meta.icc, undefined)
  assert.equal(meta.xmp, undefined)
  assert.equal(meta.iptc, undefined)
  for (const marker of [
    'Exif',
    'GPS',
    'PhoneCo',
    'secret-owner',
    'http://ns.adobe.com'
  ]) {
    assert.equal(contains(data, marker), false, marker)
  }
})

test('prepareCover applies the orientation before dropping it', async () => {
  const flat = await sharp({
    create: { width: 800, height: 400, channels: 3, background: '#357' }
  })
    .jpeg()
    .toBuffer()
  // orientation 6: the viewer turns it a quarter, so it is really 400 x 800
  const sideways = await sharp(flat)
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer()
  const { data } = await prepareCover(sideways, 600)
  const meta = await sharp(data).metadata()

  assert.ok((meta.height ?? 0) > (meta.width ?? 0))
  assert.equal(meta.orientation, undefined)
})

test('fetchCover returns prepared bytes for a recipe with a cover', async () => {
  const photo = await photoWithTags(1600, 1200)
  const cover = await fetchCover({ id: 'r', hasCover: true }, async () => photo)

  assert.ok(cover)
  assert.equal((await sharp(cover).metadata()).width, 600)
})

test('fetchCover never throws: failures and a missing cover give undefined', async () => {
  const fail = async () => {
    throw new Error(
      'https://prod-files-secure.s3.amazonaws.com/x?X-Amz-Signature=1'
    )
  }

  assert.equal(await fetchCover({ id: 'r', hasCover: true }, fail), undefined)
  assert.equal(
    await fetchCover({ id: 'r', hasCover: true }, async () => undefined),
    undefined
  )
  assert.equal(
    await fetchCover(
      { id: 'r', hasCover: true },
      async () => new Uint8Array([1, 2, 3])
    ),
    undefined
  )

  let called = false
  const none = await fetchCover({ id: 'r', hasCover: false }, async () => {
    called = true
    return undefined
  })

  assert.equal(none, undefined)
  assert.equal(called, false)
})
