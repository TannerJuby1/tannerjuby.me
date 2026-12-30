import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import test from 'node:test'

import {
  boxesOverlap,
  buildPinsSvg,
  labelBox,
  loadFont
} from '../../scripts/topo/pins-svg.mjs'

import {
  formatElevation,
  pinLabel,
  pinsForPlace,
  placeMinElevationM,
  topoPins,
  type TopoPin
} from './pins.ts'
import { cabinPosition } from './cabin.ts'
import { mapSize, pinPosition, topoPlaceFor, type TopoPage } from './topo.ts'

const pages: TopoPage[] = [
  'home',
  'portfolio',
  'cookbook',
  'resume',
  'recipe',
  'project'
]

test('elevations are shown in feet, to the nearest 10, with a thousands separator', () => {
  // metres from Wikidata: 3712 m is 12,178 ft, shown as the 12,180 ft on the map
  assert.equal(formatElevation(3712), '12,180 FT')
  assert.equal(formatElevation(4350), '14,270 FT')
  assert.equal(formatElevation(3446), '11,310 FT')
  assert.equal(formatElevation(3663), '12,020 FT')
})

test('a label is the short upper-case name, then the elevation when there is one', () => {
  const base = { kind: 'peak', lat: 0, lon: 0, source: 'x' } as const

  assert.equal(
    pinLabel({ ...base, name: 'Mount Zirkel', elevationM: 3712 }),
    'MT. ZIRKEL 12,180 FT'
  )
  assert.equal(
    pinLabel({ ...base, name: 'Lost Ranger Peak' }),
    'LOST RANGER PEAK'
  )
  assert.equal(
    pinLabel({ ...base, kind: 'ski', name: 'Loveland Ski Area' }),
    'LOVELAND SKI AREA'
  )
})

test('every place has 3 to 5 pins', () => {
  for (const page of pages) {
    const count = pinsForPlace(topoPlaceFor(page).id).length

    assert.ok(count >= 3 && count <= 5, `${page}: ${count}`)
  }
})

test('every pin has a name, a source, coordinates near its map and a plausible elevation', () => {
  for (const [id, pins] of Object.entries(topoPins)) {
    const place = topoPlaceFor(
      pages.find((page) => topoPlaceFor(page).id === id)!
    )

    for (const pin of pins as TopoPin[]) {
      assert.ok(pin.name.trim(), id)
      assert.ok(pin.source.trim(), `${id} ${pin.name}`)
      // within half a degree of the map's centre (the maps are about 0.5 by 0.3 degrees)
      assert.ok(Math.abs(pin.lat - place.lat) < 0.5, `${pin.name} lat`)
      assert.ok(Math.abs(pin.lon - place.lon) < 0.5, `${pin.name} lon`)
      if (pin.elevationM !== undefined) {
        // each range has its own floor (the Black Hills are far lower than the Rockies)
        assert.ok(pin.elevationM >= placeMinElevationM[place.id], pin.name)
        assert.ok(pin.elevationM < 4420, pin.name)
        assert.ok(
          pin.elevationSource?.trim(),
          `${pin.name} needs an elevation source`
        )
      }
    }
  }
  assert.equal(placeMinElevationM['black-hills'], 900)
  assert.equal(placeMinElevationM['berthoud-pass'], 1800)
})

test('pins sit in the central 70% of their map, so a cover crop keeps them', () => {
  for (const page of pages) {
    const place = topoPlaceFor(page)

    for (const pin of pinsForPlace(place.id)) {
      const { x, y } = pinPosition(place, pin.lat, pin.lon)

      assert.ok(
        x >= mapSize.width * 0.15 && x <= mapSize.width * 0.85,
        `${pin.name} x ${x}`
      )
      assert.ok(
        y >= mapSize.height * 0.15 && y <= mapSize.height * 0.85,
        `${pin.name} y ${y}`
      )
    }
  }
})

test('no two pins on a map share a name or a spot, and labels stay 12% of the width apart (The Cabin: no overlap)', () => {
  const minDistance = mapSize.width * 0.12

  for (const page of pages) {
    const place = topoPlaceFor(page)
    const pins = pinsForPlace(place.id)
    const spots = pins.map((pin) => pinPosition(place, pin.lat, pin.lon))

    assert.equal(new Set(pins.map((pin) => pin.name)).size, pins.length)

    for (let i = 0; i < pins.length; i++) {
      for (let j = i + 1; j < pins.length; j++) {
        const distance = Math.hypot(
          spots[i]!.x - spots[j]!.x,
          spots[i]!.y - spots[j]!.y
        )

        if (pins[i]!.name === 'The Cabin' || pins[j]!.name === 'The Cabin') {
          // The Cabin is at a position the owner chose, so it is held to what
          // matters on the page: no two labels (or markers) may overlap
          const font = loadFont()
          const [a, b] = [i, j].map((k) => labelBox(place, pins[k]!, font))

          assert.ok(
            !boxesOverlap(a!, b!),
            `${pins[i]!.name} and ${pins[j]!.name} overlap`
          )
          continue
        }

        assert.ok(
          distance >= minDistance,
          `${pins[i]!.name} and ${pins[j]!.name} are ${distance.toFixed(1)} apart`
        )
      }
    }
  }
})

test('the page maps the user named are pinned: Mt. Zirkel, Loveland Ski Area', () => {
  assert.ok(
    pinsForPlace('park-range').some((pin) => pin.name === 'Mount Zirkel')
  )
  assert.ok(
    pinsForPlace('loveland').some((pin) => pin.name === 'Loveland Ski Area')
  )
})

const viewBoxOf = (svg: string) => /viewBox="([^"]+)"/.exec(svg)?.[1]

test('every place has a pins SVG next to its terrain file, same viewBox, no fixed size, under 12 KB', () => {
  for (const page of pages) {
    const { id } = topoPlaceFor(page)
    const contours = readFileSync(`public/topo/${id}.svg`, 'utf8')
    const pins = readFileSync(`public/topo/${id}-pins.svg`, 'utf8')

    assert.equal(viewBoxOf(pins), viewBoxOf(contours), id)
    assert.equal(viewBoxOf(pins), '0 0 512 288')
    assert.doesNotMatch(pins.slice(0, pins.indexOf('>')), /\swidth=|\sheight=/)
    assert.ok(statSync(`public/topo/${id}-pins.svg`).size < 12 * 1024, id)
    // drawn in the current colour, like the contours, and no text element (fonts do not load in a mask)
    assert.match(pins, /fill="currentColor"/)
    assert.doesNotMatch(pins, /<text|font-family/)
  }
})

test('each pins SVG has one marker and one label per pin', () => {
  for (const page of pages) {
    const { id } = topoPlaceFor(page)
    const svg = readFileSync(`public/topo/${id}-pins.svg`, 'utf8')
    const groups = [
      ...svg.matchAll(
        /<g data-pin="([^"]+)"><path d="[^"]+" fill="none" stroke="currentColor" stroke-width="0\.3"\/><g transform="[^"]+">(?:<use [^>]+\/>)+<\/g><\/g>/g
      )
    ]

    assert.deepEqual(
      groups.map((group) => group[1]),
      pinsForPlace(id).map((pin) => pin.name),
      id
    )
  }
})

test('the committed pins SVGs are what the generator makes, and it is deterministic', () => {
  const font = loadFont()

  for (const page of pages) {
    const place = topoPlaceFor(page)
    const once = buildPinsSvg(place, pinsForPlace(place.id), font)
    const twice = buildPinsSvg(place, pinsForPlace(place.id), font)

    assert.equal(once, twice)
    assert.equal(
      readFileSync(`public/topo/${place.id}-pins.svg`, 'utf8'),
      once,
      `${place.id}-pins.svg is stale: run node --experimental-strip-types scripts/topo/pins.mjs`
    )
  }
})

// The cabin is a private place: only a displaced position may be in the project,
// and its street must not appear anywhere in it. The pin appears once the one-off
// scripts/topo/add-cabin-pin.mjs has run; until then there is nothing to check.
test('The Cabin, when drawn, is labelled so, has no elevation, 3 decimals at most, and sits inside the Black Hills central region', () => {
  const cabin = pinsForPlace('black-hills').find(
    (pin) => pin.name === 'The Cabin'
  )

  assert.equal(cabinPosition === undefined, cabin === undefined)
  if (!cabin) return

  const decimals = (value: number) => (String(value).split('.')[1] ?? '').length
  const place = topoPlaceFor('recipe')
  const { x, y } = pinPosition(place, cabin.lat, cabin.lon)

  assert.equal(pinLabel(cabin), 'THE CABIN')
  assert.equal(cabin.elevationM, undefined)
  assert.equal(cabin.source, 'owner-provided, coarsened')
  assert.ok(decimals(cabin.lat) <= 3 && decimals(cabin.lon) <= 3)
  assert.ok(x >= 76.8 && x <= 435.2 && y >= 43.2 && y <= 244.8, `${x} ${y}`)
})

test('the cabin street name appears nowhere in the project files', () => {
  // spelled out of parts, so this file does not contain it itself
  const street = String.fromCharCode(65, 115, 116, 101, 114)
  const hits: string[] = []
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = `${dir}/${entry.name}`

      if (entry.isDirectory()) walk(path)
      else if (readFileSync(path).toString('latin1').includes(street))
        hits.push(path)
    }
  }

  for (const dir of ['lib', 'scripts', 'public', 'docs', 'app', 'components'])
    walk(dir)

  assert.deepEqual(hits, [])
})
