import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import test from 'node:test'

import {
  displace,
  drawDisplacement,
  minDisplacementM,
  maxDisplacementM
} from '../../scripts/topo/displace.mjs'
import {
  parsePoint,
  placeAsIs,
  placeCabin,
  resolveCabinPoint,
  validatePoint
} from '../../scripts/topo/add-cabin-pin.mjs'
import { loadFont } from '../../scripts/topo/pins-svg.mjs'
import { pinsForPlace } from './pins.ts'

const metresPerDegree = 111_320

test('the displacement band is 1 to 3 km', () => {
  assert.equal(minDisplacementM, 1000)
  assert.equal(maxDisplacementM, 3000)
})

test('moving north or east by a known distance changes the coordinates by hand-worked amounts', () => {
  // 1 km north: 1000 / 111,320 = 0.008983 degrees of latitude
  const north = displace(44.4, -103.85, 1000, 0)

  assert.ok(Math.abs(north.lat - 44.4 - 1000 / metresPerDegree) < 1e-5)
  assert.ok(Math.abs(north.lon + 103.85) < 1e-9)

  // 2 km east at 44.4 N: 2000 / (111,320 * cos 44.4 deg) = 0.025165 degrees of longitude
  const east = displace(44.4, -103.85, 2000, 90)
  const expected = 2000 / (metresPerDegree * Math.cos((44.4 * Math.PI) / 180))

  assert.ok(Math.abs(east.lon + 103.85 - expected) < 1e-5)
  assert.ok(Math.abs(east.lat - 44.4) < 1e-5)
  // south and west go the other way
  assert.ok(displace(44.4, -103.85, 1000, 180).lat < 44.4)
  assert.ok(displace(44.4, -103.85, 1000, 270).lon < -103.85)
})

test('a draw is a distance within the band and a bearing in 0 to 360, from the random source it is given', () => {
  assert.deepEqual(
    drawDisplacement(() => 0),
    { distanceM: 1000, bearing: 0 }
  )
  assert.deepEqual(
    drawDisplacement(() => 0.5),
    { distanceM: 2000, bearing: 180 }
  )
  const high = drawDisplacement(() => 0.999999)

  assert.ok(high.distanceM < 3000 && high.bearing < 360)
})

// ---- add-cabin-pin.mjs: what may enter the displacement maths ----
// Only made-up points here; the real one is never in the project.
const inside = { lat: 44.4, lon: -103.85 }

test('a finite point inside the Black Hills window passes, and is returned as numbers', () => {
  assert.deepEqual(validatePoint(inside), inside)
  // the corners of the central area are fine too
  assert.ok(validatePoint({ lat: 44.33, lon: -103.9 }))
})

test('NaN, Infinity, strings, missing values and non-objects are refused', () => {
  for (const bad of [
    { lat: Number.NaN, lon: -103.85 },
    { lat: 44.4, lon: Number.NaN },
    { lat: Number.POSITIVE_INFINITY, lon: -103.85 },
    { lat: 44.4, lon: Number.NEGATIVE_INFINITY },
    { lat: '44.4', lon: -103.85 },
    { lat: 44.4, lon: '-103.85' },
    { lat: 44.4 },
    {},
    null,
    undefined,
    'nope',
    44.4
  ]) {
    assert.equal(validatePoint(bad), undefined, JSON.stringify(bad))
  }
})

test('out-of-range latitude or longitude is refused', () => {
  for (const bad of [
    { lat: 90.1, lon: -103.85 },
    { lat: -90.1, lon: -103.85 },
    { lat: 44.4, lon: 180.1 },
    { lat: 44.4, lon: -180.1 }
  ]) {
    assert.equal(validatePoint(bad), undefined)
  }
})

test('a valid point outside the Black Hills window, beyond a few km of margin, is refused', () => {
  for (const bad of [
    { lat: 39.68, lon: -105.9 }, // Colorado
    { lat: 44.4, lon: -101.5 }, // far east
    { lat: 46.5, lon: -103.85 }, // far north
    { lat: 42.0, lon: -103.85 } // far south
  ]) {
    assert.equal(validatePoint(bad), undefined)
  }
})

test('CABIN_POINT is "lat,lon" in decimal degrees and nothing else', () => {
  assert.deepEqual(parsePoint('44.4,-103.85'), inside)
  assert.deepEqual(parsePoint(' 44.4 , -103.85 '), inside)
  for (const bad of [
    '',
    '44.4',
    '44.4,',
    ',-103.85',
    'a,b',
    '44.4,-103.85,5',
    '44.4 -103.85',
    '1e2,0',
    '0x10,1'
  ]) {
    assert.equal(parsePoint(bad), undefined, bad)
  }
})

test('a point that fails validation stops with a message that echoes neither point nor address', async () => {
  const shout = () => {
    throw new Error('the network must not be called')
  }

  await assert.rejects(
    resolveCabinPoint({ CABIN_POINT: '10.5,20.5' }, shout),
    (error: Error) => {
      assert.ok(!/10\.5|20\.5/.test(error.message))
      return true
    }
  )
  await assert.rejects(resolveCabinPoint({ CABIN_POINT: 'garbage' }, shout))
  await assert.rejects(
    resolveCabinPoint({}, shout),
    /CABIN_POINT or CABIN_ADDRESS/
  )
})

test('CABIN_POINT mode makes no network call at all', async () => {
  let calls = 0
  const fetchImpl = (async () => {
    calls++
    throw new Error('the network must not be called')
  }) as unknown as typeof fetch

  assert.deepEqual(
    await resolveCabinPoint(
      { CABIN_POINT: '44.4,-103.85', CABIN_ADDRESS: 'ignored' },
      fetchImpl
    ),
    inside
  )
  assert.equal(calls, 0)
})

test('the address path validates what the geocoder returns, and says nothing about it', async () => {
  const answer = (x: unknown, y: unknown) =>
    (async () =>
      new Response(
        JSON.stringify({
          result: { addressMatches: [{ coordinates: { x, y } }] }
        })
      )) as unknown as typeof fetch

  assert.deepEqual(
    await resolveCabinPoint(
      { CABIN_ADDRESS: 'somewhere' },
      answer(-103.85, 44.4)
    ),
    inside
  )
  for (const [x, y] of [
    [Number.NaN, 44.4],
    ['-103.85', '44.4'],
    [-103.85, 95],
    [-90, 30]
  ]) {
    await assert.rejects(
      resolveCabinPoint({ CABIN_ADDRESS: 'somewhere' }, answer(x, y)),
      (error: Error) => {
        assert.ok(!/somewhere|103|44|95/.test(error.message))
        return true
      }
    )
  }
  // no match at all
  await assert.rejects(
    resolveCabinPoint(
      { CABIN_ADDRESS: 'somewhere' },
      (async () =>
        new Response(
          JSON.stringify({ result: { addressMatches: [] } })
        )) as unknown as typeof fetch
    ),
    /not found/
  )
})

// ---- --as-is: the given point is already the display position ----
// Made-up points only (6 decimals on purpose, to see the rounding).
const others = pinsForPlace('black-hills').filter(
  (pin) => pin.name !== 'The Cabin'
)
const font = loadFont()

test('as-is writes the given point rounded to 3 decimals, without any displacement', () => {
  const result = placeAsIs({ lat: 44.401234, lon: -103.851234 }, others, font)

  assert.deepEqual(result, { position: { lat: 44.401, lon: -103.851 } })
})

test('the pure helper placeAsIs touches neither the network nor randomness', () => {
  assert.equal(placeAsIs.length, 3)
  // run with both globals broken: it must not touch them
  const { fetch: realFetch } = globalThis
  const realRandom = Math.random

  globalThis.fetch = (() => {
    throw new Error('network')
  }) as typeof fetch
  Math.random = () => {
    throw new Error('random')
  }
  try {
    assert.ok(
      'position' in
        placeAsIs({ lat: 44.401234, lon: -103.851234 }, others, font)
    )
  } finally {
    globalThis.fetch = realFetch
    Math.random = realRandom
  }
})

test('as-is refuses a point outside the window, outside the central region, or not a point', () => {
  assert.deepEqual(placeAsIs({ lat: 39.68, lon: -105.9 }, others, font), {
    problem: 'outside the Black Hills window'
  })
  // inside the window but in its outer 15%
  assert.deepEqual(placeAsIs({ lat: 44.55, lon: -103.85 }, others, font), {
    problem: 'outside the central region of the map'
  })
  assert.deepEqual(placeAsIs({ lat: Number.NaN, lon: -103.85 }, others, font), {
    problem: 'outside the Black Hills window'
  })
})

test('as-is reports, and does not move, a point whose label would overlap another pin label', () => {
  // right on top of Crow Peak
  const crow = others.find((pin) => pin.name === 'Crow Peak')!
  const result = placeAsIs(
    { lat: crow.lat + 0.0003, lon: crow.lon },
    others,
    font
  )

  assert.deepEqual(result, {
    problem: 'its label would overlap another pin label'
  })
})

test('as-is only works with CABIN_POINT, never with an address lookup', async () => {
  await assert.rejects(
    resolveCabinPoint(
      { CABIN_ADDRESS: 'somewhere' },
      (async () => {
        throw new Error('network')
      }) as unknown as typeof fetch,
      { asIs: true }
    ),
    /CABIN_POINT/
  )
  assert.deepEqual(
    await resolveCabinPoint(
      { CABIN_POINT: '44.4,-103.85' },
      (async () => {
        throw new Error('network')
      }) as unknown as typeof fetch,
      { asIs: true }
    ),
    { lat: 44.4, lon: -103.85 }
  )
})

test('the script header documents --as-is as a developer-chosen display position, and displacement stays the default', async () => {
  const { readFileSync } = await import('node:fs')
  const source = readFileSync('scripts/topo/add-cabin-pin.mjs', 'utf8')

  assert.match(source, /--as-is/)
  assert.match(source, /developer-chosen display position/)
  // displacement is still what runs without the flag
  assert.match(source, /drawDisplacement\(random\)/)
})

// ---- the real path of the script, with a recording fetch and a random source ----
// sharp is CommonJS: loaded this way so type-aware lint can follow the test file
const sharp = createRequire(import.meta.url)('sharp')

const requestUrl = (input: unknown) =>
  new URL(
    typeof input === 'string' ? input : String((input as URL).href ?? input)
  )

// a 256 x 256 terrarium tile that decodes to 1,024 m everywhere (R = 132)
async function landTile() {
  return sharp(
    Buffer.alloc(256 * 256 * 3, 0).map((_, i) => (i % 3 === 0 ? 132 : 0)),
    {
      raw: { width: 256, height: 256, channels: 3 }
    }
  )
    .png()
    .toBuffer()
}

function seams() {
  const urls: string[] = []
  let draws = 0
  const written: Array<{ lat: number; lon: number }> = []

  return {
    urls,
    written,
    draws: () => draws,
    options: {
      fetchImpl: (async (input: unknown) => {
        urls.push(requestUrl(input).href)

        return new Response(new Uint8Array(await landTile()))
      }) as unknown as typeof fetch,
      // distance 1.5 km, then bearing 270 (west), and again
      random: () => [0.25, 0.75][draws++ % 2]!,
      write: (position: { lat: number; lon: number }) => written.push(position)
    }
  }
}

// the public AWS elevation tiles: https://s3.amazonaws.com/elevation-tiles-prod/...
const isTileUrl = (url: string) => {
  const { hostname, pathname } = new URL(url)

  return (
    hostname === 's3.amazonaws.com' &&
    pathname.startsWith('/elevation-tiles-prod/terrarium/11/')
  )
}
const geocoderHost = 'geocoding.geo.census.gov'

test('--as-is: no address lookup and no random draw; the only network access is one public elevation tile', async () => {
  const run = seams()
  const result = await placeCabin(
    { env: { CABIN_POINT: '44.401234,-103.851234' }, asIs: true },
    run.options
  )

  assert.deepEqual(result, { position: { lat: 44.401, lon: -103.851 } })
  assert.deepEqual(run.written, [{ lat: 44.401, lon: -103.851 }])
  // randomness is never drawn
  assert.equal(run.draws(), 0)
  // the geocoder is never asked, and everything fetched is an elevation tile
  assert.ok(run.urls.every((url) => !url.includes(geocoderHost)))
  assert.ok(run.urls.every(isTileUrl))
  assert.ok(
    run.urls.every((url) => new URL(url).hostname.endsWith('.amazonaws.com'))
  )
  // at most one tile (zoom 11, covering the point), and never the address or point in a URL
  assert.equal(run.urls.length, 1)
  assert.match(run.urls[0]!, /\/terrarium\/11\/\d+\/\d+\.png$/)
})

test('--as-is with a problem (outside the central region) fetches nothing at all', async () => {
  const run = seams()
  const result = await placeCabin(
    { env: { CABIN_POINT: '44.55,-103.85' }, asIs: true },
    run.options
  )

  assert.deepEqual(result, { problem: 'outside the central region of the map' })
  assert.equal(run.urls.length, 0)
  assert.equal(run.draws(), 0)
  assert.deepEqual(run.written, [])
})

test('default mode with CABIN_POINT: no geocoder request, randomness is drawn, tiles are the only requests', async () => {
  const run = seams()
  const result = await placeCabin(
    { env: { CABIN_POINT: '44.401234,-103.851234' }, asIs: false },
    run.options
  )

  assert.ok('position' in result)
  // a distance and a bearing at least
  assert.ok(run.draws() >= 2)
  assert.ok(run.urls.length >= 1)
  assert.ok(run.urls.every(isTileUrl))
  assert.ok(run.urls.every((url) => !url.includes(geocoderHost)))
  assert.equal(run.written.length, 1)
})
