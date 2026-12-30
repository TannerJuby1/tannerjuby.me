// Draws a place's contour SVG into public/topo/<id>.svg the same way
// scripts/design/step13/terrain.mjs drew the first five (same zoom, crop,
// smoothing and contour intervals; the two share contour.mjs, and the Web
// Mercator math is lib/topo/topo.ts), but for the places named on the command
// line, with the coordinates from the place table:
//   node --experimental-strip-types scripts/topo/terrain.mjs black-hills
// Needs the network the first time (AWS Terrain Tiles: Mapzen / USGS / NASA
// SRTM, public data); tiles are cached under node_modules/.cache/topo-tiles.
// `--check <id>` prints the SVG's size and its sha instead of writing, so a
// re-run can be compared with what is committed.
import { createRequire } from 'node:module'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { mapCrop, topoPlaceList, worldPixel } from '../../lib/topo/topo.ts'
import { blur, contours, pathD } from '../design/step13/contour.mjs'

const sharp = createRequire(import.meta.url)('sharp')
const root = join(dirname(fileURLToPath(import.meta.url)), '../..')
const cache = join(root, 'node_modules/.cache/topo-tiles')
const { zoom, width: cropWidth, height: cropHeight, downsample } = mapCrop

async function tile(x, y) {
  const file = join(cache, `${zoom}-${x}-${y}.png`)

  try {
    return await readFile(file)
  } catch {
    // not cached yet
  }

  const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${zoom}/${x}/${y}.png`
  const response = await fetch(url)

  if (!response.ok) throw new Error(`${url} -> ${response.status}`)

  const buffer = Buffer.from(await response.arrayBuffer())

  await mkdir(cache, { recursive: true })
  await writeFile(file, buffer)
  return buffer
}

async function contourSvg(place) {
  const [cx, cy] = worldPixel(place.lat, place.lon)
  const x0 = Math.round(cx - cropWidth / 2)
  const y0 = Math.round(cy - cropHeight / 2)
  const tx0 = Math.floor(x0 / 256)
  const tx1 = Math.floor((x0 + cropWidth - 1) / 256)
  const ty0 = Math.floor(y0 / 256)
  const ty1 = Math.floor((y0 + cropHeight - 1) / 256)
  const elevation = new Float32Array(cropWidth * cropHeight)

  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      const { data, info } = await sharp(await tile(tx, ty))
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true })

      for (let py = 0; py < 256; py++) {
        for (let px = 0; px < 256; px++) {
          const gx = tx * 256 + px - x0
          const gy = ty * 256 + py - y0

          if (gx < 0 || gy < 0 || gx >= cropWidth || gy >= cropHeight) continue

          const i = (py * 256 + px) * info.channels

          elevation[gy * cropWidth + gx] =
            data[i] * 256 + data[i + 1] + data[i + 2] / 256 - 32768
        }
      }
    }
  }

  // average 2 x 2, then smooth
  const w = cropWidth / downsample
  const h = cropHeight / downsample
  let grid = new Float32Array(w * h)

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0

      for (let dy = 0; dy < downsample; dy++) {
        for (let dx = 0; dx < downsample; dx++) {
          sum +=
            elevation[(y * downsample + dy) * cropWidth + x * downsample + dx]
        }
      }
      grid[y * w + x] = sum / (downsample * downsample)
    }
  }
  grid = blur(grid, w, h, 6)

  let min = Infinity
  let max = -Infinity

  for (const value of grid) {
    if (value < min) min = value
    if (value > max) max = value
  }

  // the interval gives roughly 28 to 45 contour levels
  const steps = [20, 25, 40, 50, 80, 100, 125, 200]
  const interval = steps.find((step) => (max - min) / step <= 45) ?? 200
  let minor = ''
  let index = ''

  for (
    let level = Math.ceil(min / interval) * interval;
    level < max;
    level += interval
  ) {
    const d = pathD(contours(grid, w, h, level), 1, 0.5, 9)

    if (!d) continue
    if (Math.round(level / interval) % 5 === 0) index += d
    else minor += d
  }

  console.log(
    `${place.id}: ${Math.round(min)} to ${Math.round(max)} m, every ${interval} m`
  )

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">` +
    `<path d="${minor}" stroke-width="0.8" vector-effect="non-scaling-stroke"/>` +
    `<path d="${index}" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>\n`
  )
}

const args = process.argv.slice(2)
const check = args[0] === '--check'
const ids = check ? args.slice(1) : args

if (ids.length === 0) {
  console.error('Name the places to draw, for example: black-hills')
  process.exit(1)
}

for (const id of ids) {
  const place = topoPlaceList.find((candidate) => candidate.id === id)

  if (!place) {
    console.error(`No place called ${id}`)
    process.exit(1)
  }

  const svg = await contourSvg(place)

  if (check) {
    const committed = await readFile(
      join(root, `public/topo/${id}.svg`),
      'utf8'
    )

    console.log(
      `${id}: ${svg.length} bytes, ${svg === committed ? 'identical to' : 'DIFFERENT from'} public/topo/${id}.svg`
    )
  } else {
    await writeFile(join(root, `public/topo/${id}.svg`), svg)
    console.log(`wrote public/topo/${id}.svg (${svg.length} bytes)`)
  }
}
