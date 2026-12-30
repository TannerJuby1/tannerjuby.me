// Checks every pin in lib/topo/pins.ts against the terrain tiles the maps are
// drawn from (AWS Terrain Tiles, "terrarium" encoding, zoom 11), and exits 1 if
// one is off:
//   node --experimental-strip-types scripts/topo/verify-pins.mjs
// Needs the network. A peak's terrain value is the highest within 300 m, a
// pass's, town's and ski area's the terrain at the point. A stated elevation must be
// within 60 m of it; a pin with none must be a high point of its surroundings
// (the terrain at the point within 60 m of the highest within 300 m), except a
// ski area, which sits on a slope and is only listed.
import { createRequire } from 'node:module'

import { pinsForPlace } from '../../lib/topo/pins.ts'
import { mapCrop, topoPlaceList, worldPixel } from '../../lib/topo/topo.ts'

const sharp = createRequire(import.meta.url)('sharp')
const { zoom } = mapCrop
const tolerance = 60
const tiles = new Map()

async function tile(x, y) {
  const key = `${x}/${y}`

  if (!tiles.has(key)) {
    const response = await fetch(
      `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${zoom}/${x}/${y}.png`
    )
    const { data, info } = await sharp(
      Buffer.from(await response.arrayBuffer())
    )
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true })

    tiles.set(key, { data, channels: info.channels })
  }
  return tiles.get(key)
}

async function elevation(wx, wy) {
  const { data, channels } = await tile(
    Math.floor(wx / 256),
    Math.floor(wy / 256)
  )
  const i = ((Math.floor(wy) % 256) * 256 + (Math.floor(wx) % 256)) * channels

  return data[i] * 256 + data[i + 1] + data[i + 2] / 256 - 32768
}

async function highestWithin(lat, lon, metres) {
  const [wx, wy] = worldPixel(lat, lon)
  const radius = Math.ceil(
    metres / ((156543.03392 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom)
  )
  let highest = -Infinity

  for (let dx = -radius; dx <= radius; dx++) {
    for (let dy = -radius; dy <= radius; dy++) {
      if (dx * dx + dy * dy <= radius * radius) {
        highest = Math.max(highest, await elevation(wx + dx, wy + dy))
      }
    }
  }
  return highest
}

let failed = 0

console.log('place | pin | source elevation m | terrain m | delta m | result')

for (const place of topoPlaceList) {
  for (const pin of pinsForPlace(place.id)) {
    const [wx, wy] = worldPixel(pin.lat, pin.lon)
    const at = await elevation(wx, wy)
    const terrain =
      pin.kind === 'peak' ? await highestWithin(pin.lat, pin.lon, 300) : at
    let result = 'ok'
    let delta = '-'

    if (pin.elevationM !== undefined) {
      delta = Math.round(terrain - pin.elevationM)
      if (Math.abs(delta) > tolerance) result = 'FAIL'
    } else if (pin.kind === 'peak') {
      const high = await highestWithin(pin.lat, pin.lon, 300)

      delta = `high point ${Math.round(at - high)}`
      if (high - at > tolerance) result = 'FAIL'
    } else {
      result = 'listed'
    }
    if (result === 'FAIL') failed++
    console.log(
      `${place.id} | ${pin.name} | ${pin.elevationM ?? '-'} | ${Math.round(terrain)} | ${delta} | ${result}`
    )
  }
}
process.exit(failed > 0 ? 1 : 0)
