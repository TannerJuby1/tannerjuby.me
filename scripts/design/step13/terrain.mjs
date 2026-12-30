// Real-terrain contour SVGs from AWS Terrain Tiles (terrarium). Run: node scripts/design/step13/terrain.mjs
// Terrain Tiles on AWS: Mapzen / USGS / NASA SRTM, public data.
import { mkdir, readFile, writeFile, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { blur, contours, pathD } from './contour.mjs'

// sharp is CommonJS and type-aware lint cannot follow a static import of it
const sharp = createRequire(import.meta.url)('sharp')
const here = dirname(fileURLToPath(import.meta.url))
const cache = join(here, '.cache')
const out = join(here, '../../../docs/design/topo')
const Z = 11
const WIN_W = 1024 // px at zoom 11 (about 60 km wide at 40N)
const WIN_H = 576
const DOWN = 2 // 2x2 average -> 512 x 288 grid
const places = [
  { id: 'berthoud-pass', name: 'Berthoud Pass', lat: 39.8, lon: -105.78 },
  { id: 'loveland', name: 'Loveland Ski Area', lat: 39.68, lon: -105.9 },
  { id: 'winter-park', name: 'Winter Park', lat: 39.89, lon: -105.76 },
  {
    id: 'park-range',
    name: 'Park Range / Mount Zirkel',
    lat: 40.79,
    lon: -106.66
  },
  {
    id: 'snowy-range',
    name: 'Snowy Range / Medicine Bow Peak',
    lat: 41.36,
    lon: -106.32
  }
]

async function tile(x, y) {
  const file = join(cache, `${Z}-${x}-${y}.png`)
  try {
    return await readFile(file)
  } catch {}
  const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url} -> ${res.status}`)
  const buf = Buffer.from(await res.arrayBuffer())
  await mkdir(cache, { recursive: true })
  await writeFile(file, buf)
  return buf
}

const worldPx = (lat, lon) => {
  const n = 256 * 2 ** Z
  const x = ((lon + 180) / 360) * n
  const s = Math.sin((lat * Math.PI) / 180)
  const y = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n
  return [x, y]
}

const results = []
for (const p of places) {
  try {
    const [cx, cy] = worldPx(p.lat, p.lon)
    const x0 = Math.round(cx - WIN_W / 2)
    const y0 = Math.round(cy - WIN_H / 2)
    const tx0 = Math.floor(x0 / 256)
    const tx1 = Math.floor((x0 + WIN_W - 1) / 256)
    const ty0 = Math.floor(y0 / 256)
    const ty1 = Math.floor((y0 + WIN_H - 1) / 256)
    const elev = new Float32Array(WIN_W * WIN_H)
    for (let ty = ty0; ty <= ty1; ty++)
      for (let tx = tx0; tx <= tx1; tx++) {
        const { data, info } = await sharp(await tile(tx, ty))
          .removeAlpha()
          .raw()
          .toBuffer({ resolveWithObject: true })
        for (let py = 0; py < 256; py++)
          for (let px = 0; px < 256; px++) {
            const gx = tx * 256 + px - x0
            const gy = ty * 256 + py - y0
            if (gx < 0 || gy < 0 || gx >= WIN_W || gy >= WIN_H) continue
            const i = (py * 256 + px) * info.channels
            elev[gy * WIN_W + gx] =
              data[i] * 256 + data[i + 1] + data[i + 2] / 256 - 32768
          }
      }
    // downsample
    const w = WIN_W / DOWN
    const h = WIN_H / DOWN
    let g = new Float32Array(w * h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let s = 0
        for (let dy = 0; dy < DOWN; dy++)
          for (let dx = 0; dx < DOWN; dx++)
            s += elev[(y * DOWN + dy) * WIN_W + x * DOWN + dx]
        g[y * w + x] = s / (DOWN * DOWN)
      }
    g = blur(g, w, h, 6)
    let mn = Infinity
    let mx = -Infinity
    for (const v of g) {
      if (v < mn) mn = v
      if (v > mx) mx = v
    }
    // pick interval so there are roughly 28-45 contour levels
    const steps = [20, 25, 40, 50, 80, 100, 125, 200]
    let interval = steps.find((s) => (mx - mn) / s <= 45) ?? 200
    let minor = ''
    let index = ''
    let count = 0
    for (
      let lv = Math.ceil(mn / interval) * interval;
      lv < mx;
      lv += interval
    ) {
      const d = pathD(contours(g, w, h, lv), 1, 0.5, 9)
      if (!d) continue
      count++
      if (Math.round(lv / interval) % 5 === 0) index += d
      else minor += d
    }
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">` +
      `<path d="${minor}" stroke-width="0.8" vector-effect="non-scaling-stroke"/>` +
      `<path d="${index}" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>\n`
    await writeFile(join(out, `${p.id}.svg`), svg)
    const size = (await stat(join(out, `${p.id}.svg`))).size
    results.push({
      ...p,
      min: Math.round(mn),
      max: Math.round(mx),
      interval,
      levels: count,
      bytes: size,
      ok: true
    })
    console.log(p.id, Math.round(mn), Math.round(mx), interval, count, size)
  } catch (err) {
    console.error('FAILED', p.id, err.message)
    results.push({ ...p, ok: false, error: err.message })
  }
}
await writeFile(
  join(here, 'terrain-results.json'),
  JSON.stringify(results, null, 1)
)
