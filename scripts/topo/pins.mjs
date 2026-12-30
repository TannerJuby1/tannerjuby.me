// Writes public/topo/<place>-pins.svg for every place, next to its terrain file:
//   node --experimental-strip-types scripts/topo/pins.mjs
// (or `pnpm topo:pins`). The pins come from lib/topo/pins.ts, their positions
// from the same Web Mercator math as the terrain files (lib/topo/topo.ts).
import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { pinsForPlace } from '../../lib/topo/pins.ts'
import { topoPlaceList } from '../../lib/topo/topo.ts'
import { buildPinsSvg, loadFont } from './pins-svg.mjs'

const out = join(dirname(fileURLToPath(import.meta.url)), '../../public/topo')
const font = loadFont()

mkdirSync(out, { recursive: true })

for (const place of topoPlaceList) {
  const file = join(out, `${place.id}-pins.svg`)

  writeFileSync(file, buildPinsSvg(place, pinsForPlace(place.id), font))
  console.log(`${place.id}-pins.svg ${statSync(file).size} bytes`)
}
