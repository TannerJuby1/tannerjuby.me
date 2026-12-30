// Generates the pool of procedural contour tiles used behind cards:
//   node scripts/topo/tiles.mjs
// Seeded value noise, then marching squares at evenly spaced levels, chained
// into polylines. Output is deterministic, so re-running changes nothing.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const out = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../public/topo/tiles'
)
const tiles = 16
const maxBytes = 6 * 1024
const cols = 40
const rows = 23
const width = 160
const height = 90
const levels = 7

function mulberry32(seed) {
  let a = seed

  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const smooth = (t) => t * t * (3 - 2 * t)

// One octave of value noise on a coarse lattice, sampled at (u, v) in 0..1.
function octave(random, cellsX, cellsY) {
  const lattice = Array.from({ length: (cellsY + 2) * (cellsX + 2) }, random)

  return (u, v) => {
    const x = u * cellsX
    const y = v * cellsY
    const i = Math.floor(x)
    const j = Math.floor(y)
    const fx = smooth(x - i)
    const fy = smooth(y - j)
    const at = (a, b) => lattice[(j + b) * (cellsX + 2) + i + a]
    const top = at(0, 0) * (1 - fx) + at(1, 0) * fx
    const bottom = at(0, 1) * (1 - fx) + at(1, 1) * fx

    return top * (1 - fy) + bottom * fy
  }
}

function field(seed) {
  const random = mulberry32(seed * 7919 + 17)
  const big = octave(random, 5, 3)
  const small = octave(random, 9, 5)
  const values = []

  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      values.push(big(i / cols, j / rows) + 0.4 * small(i / cols, j / rows))
    }
  }

  const low = Math.min(...values)
  const high = Math.max(...values)

  return values.map((value) => (value - low) / (high - low))
}

// Edges of a cell: 0 top, 1 right, 2 bottom, 3 left.
const cases = {
  1: [[3, 2]],
  2: [[2, 1]],
  3: [[3, 1]],
  4: [[0, 1]],
  6: [[0, 2]],
  7: [[0, 3]],
  8: [[0, 3]],
  9: [[0, 2]],
  11: [[0, 1]],
  12: [[3, 1]],
  13: [[2, 1]],
  14: [[3, 2]]
}

function segments(values, level) {
  const f = (i, j) => values[j * (cols + 1) + i]
  const result = []

  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const tl = f(i, j)
      const tr = f(i + 1, j)
      const br = f(i + 1, j + 1)
      const bl = f(i, j + 1)
      const code =
        (tl > level ? 8 : 0) +
        (tr > level ? 4 : 0) +
        (br > level ? 2 : 0) +
        (bl > level ? 1 : 0)
      const along = (a, b) => (level - a) / (b - a)
      // each edge point has a key shared by the two cells that touch it
      const point = [
        { key: `h${i},${j}`, x: i + along(tl, tr), y: j },
        { key: `v${i + 1},${j}`, x: i + 1, y: j + along(tr, br) },
        { key: `h${i},${j + 1}`, x: i + along(bl, br), y: j + 1 },
        { key: `v${i},${j}`, x: i, y: j + along(tl, bl) }
      ]
      let pairs = cases[code]

      if (code === 5 || code === 10) {
        const centre = (tl + tr + br + bl) / 4 > level

        pairs =
          code === 5
            ? centre
              ? [
                  [0, 3],
                  [2, 1]
                ]
              : [
                  [0, 1],
                  [3, 2]
                ]
            : centre
              ? [
                  [0, 1],
                  [3, 2]
                ]
              : [
                  [0, 3],
                  [2, 1]
                ]
      }

      for (const [a, b] of pairs ?? []) {
        result.push([point[a], point[b]])
      }
    }
  }

  return result
}

// Joins segments that share an edge point into polylines.
function chain(list) {
  const byKey = new Map()

  list.forEach((segment, index) => {
    for (const end of segment) {
      byKey.set(end.key, [...(byKey.get(end.key) ?? []), index])
    }
  })

  const used = new Set()
  const lines = []

  const next = (key) => (byKey.get(key) ?? []).find((index) => !used.has(index))

  for (let start = 0; start < list.length; start++) {
    if (used.has(start)) continue
    used.add(start)

    const line = [...list[start]]

    for (const forward of [true, false]) {
      for (;;) {
        const end = forward ? line.at(-1) : line[0]
        const index = next(end.key)

        if (index === undefined) break
        used.add(index)

        const other = list[index].find((point) => point.key !== end.key)

        if (forward) line.push(other)
        else line.unshift(other)
      }
    }

    lines.push(line)
  }

  return lines
}

const round = (value) => Math.round(value * 10) / 10

function path(lines) {
  const sx = width / cols
  const sy = height / rows

  return lines
    .map((line) => {
      const points = line.map((p) => [round(p.x * sx), round(p.y * sy)])
      let [px, py] = points[0]
      let d = `M${px} ${py}`

      for (const [x, y] of points.slice(1)) {
        const dx = round(x - px)
        const dy = round(y - py)

        d += `l${dx} ${dy}`
        px = x
        py = y
      }

      return d
    })
    .join('')
}

mkdirSync(out, { recursive: true })

for (let index = 0; index < tiles; index++) {
  const values = field(index + 1)
  const lines = []

  for (let level = 1; level <= levels; level++) {
    lines.push(...chain(segments(values, level / (levels + 1))))
  }

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" ` +
    `fill="none" stroke="currentColor" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round">` +
    `<path d="${path(lines)}"/></svg>\n`
  const bytes = Buffer.byteLength(svg)
  const name = `tile-${String(index).padStart(2, '0')}.svg`

  if (bytes > maxBytes) {
    console.error(`${name} is ${bytes} bytes, over the ${maxBytes} limit`)
    process.exit(1)
  }

  writeFileSync(join(out, name), svg)
  console.log(`${name} ${bytes} bytes`)
}
