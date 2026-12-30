import assert from 'node:assert/strict'
import { readdirSync, statSync } from 'node:fs'
import test from 'node:test'

import {
  formatCaption,
  mapSize,
  pinPosition,
  topoPlaceFor,
  topoSrc,
  topoTileFor,
  topoTileCount
} from './topo.ts'

test('each kind of page draws its own place', () => {
  assert.equal(topoSrc('home'), '/topo/berthoud-pass.svg')
  assert.equal(topoSrc('portfolio'), '/topo/park-range.svg')
  assert.equal(topoSrc('cookbook'), '/topo/snowy-range.svg')
  assert.equal(topoSrc('resume'), '/topo/loveland.svg')
  assert.equal(topoSrc('recipe'), '/topo/black-hills.svg')
  assert.equal(topoSrc('project'), '/topo/winter-park.svg')
})

test('the six terrain files are in public/topo', () => {
  const names = readdirSync('public/topo').filter(
    (name) => name.endsWith('.svg') && !name.endsWith('-pins.svg')
  )

  assert.deepEqual(names.toSorted(), [
    'berthoud-pass.svg',
    'black-hills.svg',
    'loveland.svg',
    'park-range.svg',
    'snowy-range.svg',
    'winter-park.svg'
  ])
})

test('there are 16 card tiles, none over 6 KB', () => {
  const names = readdirSync('public/topo/tiles')
    .filter((name) => name.endsWith('.svg'))
    .toSorted()

  assert.equal(topoTileCount, 16)
  assert.deepEqual(
    names,
    Array.from(
      { length: 16 },
      (_, index) => `tile-${String(index).padStart(2, '0')}.svg`
    )
  )

  for (const name of names) {
    assert.ok(
      statSync(`public/topo/tiles/${name}`).size <= 6 * 1024,
      `${name} is over 6 KB`
    )
  }
})

test('a slug picks the same tile, offset and flip every time', () => {
  // expected values worked out separately (FNV-1a of the slug, in Python)
  assert.deepEqual(topoTileFor('sourdough-bread'), {
    src: '/topo/tiles/tile-08.svg',
    x: 29,
    y: 21,
    flip: false
  })
  assert.deepEqual(topoTileFor('atomic-components'), {
    src: '/topo/tiles/tile-03.svg',
    x: 40,
    y: 8,
    flip: false
  })
  assert.deepEqual(topoTileFor(''), {
    src: '/topo/tiles/tile-05.svg',
    x: 93,
    y: 25,
    flip: true
  })
  assert.deepEqual(
    topoTileFor('sourdough-bread'),
    topoTileFor('sourdough-bread')
  )
})

test('different slugs spread over the pool, and offsets stay in 0 to 100', () => {
  const slugs = Array.from(
    { length: 80 },
    (_, index) => `recipe-number-${index}`
  )
  const picks = slugs.map(topoTileFor)

  // 80 slugs over 16 tiles: a good hash reaches nearly all of them
  assert.ok(new Set(picks.map((pick) => pick.src)).size >= 13)
  assert.ok(picks.some((pick) => pick.flip) && picks.some((pick) => !pick.flip))

  for (const { x, y } of picks) {
    assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 100)
  }
})

test('each page has one named place with its coordinates, the same place its terrain file shows', () => {
  const table = [
    ['home', 'berthoud-pass', 'Berthoud Pass', 39.8, -105.78],
    ['portfolio', 'park-range', 'Park Range / Mt. Zirkel', 40.79, -106.66],
    [
      'cookbook',
      'snowy-range',
      'Snowy Range / Medicine Bow Peak',
      41.36,
      -106.32
    ],
    ['resume', 'loveland', 'Loveland Ski Area', 39.68, -105.9],
    ['recipe', 'black-hills', 'Black Hills, SD', 44.4, -103.85],
    ['project', 'winter-park', 'Winter Park', 39.89, -105.76]
  ] as const

  for (const [page, id, name, lat, lon] of table) {
    assert.deepEqual(topoPlaceFor(page), { id, name, lat, lon })
    assert.equal(topoSrc(page), `/topo/${id}.svg`)
  }
})

test('the caption is the name and the coordinates, N/S and E/W from the signs', () => {
  assert.equal(
    formatCaption({ id: 'x', name: 'Berthoud Pass', lat: 39.8, lon: -105.78 }),
    'Berthoud Pass · 39.80°N 105.78°W'
  )
  assert.equal(
    formatCaption({
      id: 'x',
      name: 'Park Range / Mt. Zirkel',
      lat: 40.79,
      lon: -106.66
    }),
    'Park Range / Mt. Zirkel · 40.79°N 106.66°W'
  )
  assert.equal(
    formatCaption({ id: 'x', name: 'South East', lat: -33.5, lon: 18.456 }),
    'South East · 33.50°S 18.46°E'
  )
})

// The terrain files are a 1024 x 576 px crop of zoom-11 Web Mercator tiles,
// centred on the place and averaged 2 x 2, so the viewBox is 512 x 288.
test('the map is 512 x 288 and a place centre is its middle', () => {
  assert.deepEqual(mapSize, { width: 512, height: 288 })

  for (const page of [
    'home',
    'portfolio',
    'cookbook',
    'resume',
    'recipe'
  ] as const) {
    const place = topoPlaceFor(page)
    const { x, y } = pinPosition(place, place.lat, place.lon)

    // the crop origin is rounded to a whole pixel, so within half a unit
    assert.ok(Math.abs(x - 256) <= 0.5, `${place.id} x ${x}`)
    assert.ok(Math.abs(y - 144) <= 0.5, `${place.id} y ${y}`)
  }
})

test('a point one tile-width east is 128 units to the right (256 px of 2)', () => {
  const place = topoPlaceFor('home')
  // a zoom-11 tile is 360 / 2048 = 0.17578125 degrees of longitude wide
  const here = pinPosition(place, place.lat, place.lon)
  const east = pinPosition(place, place.lat, place.lon + 0.17578125)

  assert.ok(Math.abs(east.x - here.x - 128) < 1e-9)
  assert.ok(Math.abs(east.y - here.y) < 1e-9)
  // and west is left
  assert.ok(pinPosition(place, place.lat, place.lon - 0.1).x < here.x)
})

test('north is up: 0.01 degrees north at 39.8 N is about 9.48 units higher', () => {
  const place = topoPlaceFor('home')
  const here = pinPosition(place, place.lat, place.lon)
  const north = pinPosition(place, place.lat + 0.01, place.lon)

  // by hand: 2048 * 256 px / (360 degrees * cos 39.8 deg) = 1895.6 px per degree,
  // so 0.01 degrees is 18.956 px, which is 9.478 units
  assert.ok(Math.abs(here.y - north.y - 9.478) < 0.02, `${here.y - north.y}`)
  assert.ok(north.y < here.y)
})
