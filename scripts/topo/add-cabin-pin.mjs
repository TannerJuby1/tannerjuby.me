// A ONE-OFF, not part of regenerating the maps: puts "The Cabin" on the Black
// Hills map without ever recording where it really is.
//
// Give it the position in ONE of two ways (the point or address is read from the
// environment only: never printed, logged, cached or stored):
//
//   CABIN_POINT='<lat>,<lon>' node --experimental-strip-types scripts/topo/add-cabin-pin.mjs
//       decimal degrees; used INSTEAD of the lookup when set, so no network call
//       is made for it.
//   CABIN_ADDRESS='<the address>' node --experimental-strip-types scripts/topo/add-cabin-pin.mjs
//       looked up once with the US Census Bureau geocoder, the only service that
//       sees it.
//
// Either way the position must be finite numbers, latitude -90 to 90, longitude
// -180 to 180 and inside the Black Hills window (plus a margin of about 3 km), or
// the script stops with a message that repeats neither the address nor the point.
//
// By default (without --as-is) it then moves the point a random 1 to 3 km in a random direction
// (distance and bearing drawn once from the system's cryptographic random
// source), rounds to 3 decimals, checks the result is inside the map's central
// region, on land and clear of the other pins (drawing again if not), and writes
// only that displaced position to lib/topo/cabin.ts. The given position, the
// address and the draw are discarded.
//
// With --as-is the point is NOT displaced: the given point is already the display
// position (a developer-chosen display position, and nothing more), so it is
// written rounded to 3 decimals without displacement, after the same checks
// (inside the window, in the central region, on land). If its label would overlap
// another pin's label the script reports that and writes nothing instead of moving
// it. --as-is only works with CABIN_POINT: there is NO address lookup (no geocoder
// request) and NO random draw. The only network access is fetching the public AWS
// terrain tile that covers the point (zoom 11, about 20 km wide) for the on-land
// check, which reveals nothing but that tile.
//
// The committed cabin.ts is the truth from then on; the normal generators only
// read it. Run this again only with --again.
import { randomInt } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { cabinPosition } from '../../lib/topo/cabin.ts'
import { pinsForPlace } from '../../lib/topo/pins.ts'
import {
  mapSize,
  pinPosition,
  topoPlaceList,
  worldPixel
} from '../../lib/topo/topo.ts'
import { displace, drawDisplacement } from './displace.mjs'
import { boxesOverlap, labelBox, loadFont } from './pins-svg.mjs'

const sharp = createRequire(import.meta.url)('sharp')
const cabinFile = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../lib/topo/cabin.ts'
)
const place = topoPlaceList.find((candidate) => candidate.id === 'black-hills')

// How far outside the map's crop a given position may be: about 3 km (the largest
// displacement), in map units (one unit is roughly 110 m at this zoom).
const windowMargin = 30

// The point as plain finite numbers inside the world and the Black Hills window,
// or undefined. Everything that enters the displacement maths goes through this.
export function validatePoint(point) {
  if (typeof point !== 'object' || point === null) return undefined

  const { lat, lon } = point

  if (typeof lat !== 'number' || typeof lon !== 'number') return undefined
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return undefined
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return undefined

  const { x, y } = pinPosition(place, lat, lon)

  if (
    x < -windowMargin ||
    x > mapSize.width + windowMargin ||
    y < -windowMargin ||
    y > mapSize.height + windowMargin
  ) {
    return undefined
  }
  return { lat, lon }
}

// "lat,lon" in plain decimal degrees (no exponents, no hex), or undefined.
export function parsePoint(text) {
  const match =
    /^\s*(-?\d{1,3}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(text)

  return match ? { lat: Number(match[1]), lon: Number(match[2]) } : undefined
}

const round3 = (value) => Math.round(value * 1000) / 1000

function isCentral({ x, y }) {
  return (
    x >= mapSize.width * 0.15 &&
    x <= mapSize.width * 0.85 &&
    y >= mapSize.height * 0.15 &&
    y <= mapSize.height * 0.85
  )
}

// --as-is: the point is the display position already. Pure (no network, no
// random draw): the point rounded to 3 decimals, or the reason it cannot be used.
export function placeAsIs(point, otherPins, font) {
  const valid = validatePoint(point)

  if (!valid) return { problem: 'outside the Black Hills window' }

  const position = { lat: round3(valid.lat), lon: round3(valid.lon) }

  if (!isCentral(pinPosition(place, position.lat, position.lon))) {
    return { problem: 'outside the central region of the map' }
  }

  const mine = labelBox(
    place,
    { name: 'The Cabin', kind: 'place', ...position },
    font
  )

  if (otherPins.some((pin) => boxesOverlap(mine, labelBox(place, pin, font)))) {
    return { problem: 'its label would overlap another pin label' }
  }
  return { position }
}

// 0 <= value < 1, from the system's cryptographic source (the default draw)
const randomUnit = () => randomInt(0, 2 ** 32) / 2 ** 32

async function geocode(oneLine, fetchImpl) {
  const response = await fetchImpl(
    'https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?' +
      new URLSearchParams({
        address: oneLine,
        benchmark: 'Public_AR_Current',
        format: 'json'
      })
  )
  const match = (await response.json())?.result?.addressMatches?.[0]

  // unchecked here: resolveCabinPoint validates it
  return match
    ? { lat: match.coordinates?.y, lon: match.coordinates?.x }
    : undefined
}

// The position, from CABIN_POINT (no network) or else CABIN_ADDRESS (the
// geocoder), validated. Every error message is generic: it never contains the
// address or a coordinate.
export async function resolveCabinPoint(
  env,
  fetchImpl = fetch,
  { asIs = false } = {}
) {
  let point

  if (asIs && !env.CABIN_POINT) {
    throw new Error('--as-is needs CABIN_POINT (it never looks an address up).')
  }
  if (env.CABIN_POINT) {
    point = parsePoint(env.CABIN_POINT)
  } else if (env.CABIN_ADDRESS) {
    point = await geocode(env.CABIN_ADDRESS, fetchImpl)

    if (!point) {
      throw new Error('The address was not found. Nothing was written.')
    }
  } else {
    throw new Error(
      'Set CABIN_POINT or CABIN_ADDRESS (read from the environment only).'
    )
  }

  const valid = validatePoint(point)

  if (!valid) {
    throw new Error(
      'The position is not usable: it must be finite, a real latitude and longitude, and inside the Black Hills window. Nothing was written.'
    )
  }
  return valid
}

// Fetches the one public terrain tile that covers the point (and nothing else).
async function terrainAt(lat, lon, fetchImpl) {
  const [wx, wy] = worldPixel(lat, lon)
  const response = await fetchImpl(
    `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/11/${Math.floor(wx / 256)}/${Math.floor(wy / 256)}.png`
  )
  const { data, info } = await sharp(Buffer.from(await response.arrayBuffer()))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const i =
    ((Math.floor(wy) % 256) * 256 + (Math.floor(wx) % 256)) * info.channels

  return data[i] * 256 + data[i + 1] + data[i + 2] / 256 - 32768
}

function writePosition(position) {
  const source = readFileSync(cabinFile, 'utf8').replace(
    /export const cabinPosition[\s\S]*$/,
    `export const cabinPosition: { lat: number; lon: number } | undefined = {\n  lat: ${position.lat},\n  lon: ${position.lon}\n}\n`
  )

  writeFileSync(cabinFile, source)
}

// The placing itself, with its outside world injectable: `fetchImpl` (the public
// terrain tile, and the geocoder when an address is given), `random` (the
// displacement draw) and `write` (what is saved). Returns the position or the
// reason there is none.
export async function placeCabin(
  { env, asIs },
  { fetchImpl = fetch, random = randomUnit, write = writePosition } = {}
) {
  const given = await resolveCabinPoint(env, fetchImpl, { asIs })
  const otherPins = pinsForPlace('black-hills').filter(
    (pin) => pin.name !== 'The Cabin'
  )

  if (asIs) {
    const result = placeAsIs(given, otherPins, loadFont())

    if (!result.position) return result
    if (
      (await terrainAt(result.position.lat, result.position.lon, fetchImpl)) <=
      900
    ) {
      return { problem: 'the point is not on land' }
    }
    write(result.position)
    return result
  }

  const others = otherPins.map((pin) => pinPosition(place, pin.lat, pin.lon))

  for (let attempt = 0; attempt < 200; attempt++) {
    const { distanceM, bearing } = drawDisplacement(random)
    const moved = displace(given.lat, given.lon, distanceM, bearing)
    const candidate = { lat: round3(moved.lat), lon: round3(moved.lon) }
    const spot = pinPosition(place, candidate.lat, candidate.lon)
    const clear = others.every(
      (other) =>
        Math.hypot(spot.x - other.x, spot.y - other.y) >= mapSize.width * 0.12
    )

    if (
      isCentral(spot) &&
      clear &&
      (await terrainAt(candidate.lat, candidate.lon, fetchImpl)) > 900
    ) {
      write(candidate)
      return { position: candidate }
    }
  }
  return {
    problem: 'no displaced position fit the central region and the other pins'
  }
}

async function main() {
  const asIs = process.argv.includes('--as-is')

  if (cabinPosition && !process.argv.includes('--again')) {
    console.error(
      'The Cabin is already placed. Use --again to draw a new displacement.'
    )
    process.exit(1)
  }

  let result

  try {
    result = await placeCabin({ env: process.env, asIs })
  } catch (err) {
    console.error(err.message)
    process.exit(2)
  }
  if (!result.position) {
    console.error(`Nothing was written: ${result.problem}.`)
    process.exit(3)
  }
  console.log(
    asIs
      ? 'The Cabin is placed at the given display position (rounded to 3 decimals). Run `pnpm topo:pins` next.'
      : 'The Cabin is placed: displaced by a random 1 to 3 km, inside the central region. Run `pnpm topo:pins` next.'
  )
}

if (import.meta.main) await main()
