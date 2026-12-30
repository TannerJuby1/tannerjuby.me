// Marching squares + helpers for the step 13 design page. Design-review tooling, not app code.

export function contours(grid, w, h, level) {
  const segs = []
  const pt = {}
  const interp = (t, x, y) => {
    const key = `${t}${x},${y}`
    if (pt[key]) return key
    let a, b, bx, by
    if (t === 'h') {
      a = grid[y * w + x]
      b = grid[y * w + x + 1]
      bx = x + 1
      by = y
    } else {
      a = grid[y * w + x]
      b = grid[(y + 1) * w + x]
      bx = x
      by = y + 1
    }
    const f = (level - a) / (b - a)
    pt[key] = [x + (bx - x) * f, y + (by - y) * f]
    return key
  }
  for (let y = 0; y < h - 1; y++)
    for (let x = 0; x < w - 1; x++) {
      const a = grid[y * w + x] >= level
      const b = grid[y * w + x + 1] >= level
      const c = grid[(y + 1) * w + x + 1] >= level
      const d = grid[(y + 1) * w + x] >= level
      const idx = (a ? 8 : 0) | (b ? 4 : 0) | (c ? 2 : 0) | (d ? 1 : 0)
      if (idx === 0 || idx === 15) continue
      const T = () => interp('h', x, y)
      const B = () => interp('h', x, y + 1)
      const L = () => interp('v', x, y)
      const R = () => interp('v', x + 1, y)
      const add = (p, q) => segs.push([p(), q()])
      switch (idx) {
        case 1:
        case 14:
          add(L, B)
          break
        case 2:
        case 13:
          add(B, R)
          break
        case 3:
        case 12:
          add(L, R)
          break
        case 4:
        case 11:
          add(T, R)
          break
        case 5:
          add(T, L)
          add(B, R)
          break
        case 10:
          add(T, R)
          add(L, B)
          break
        case 6:
        case 9:
          add(T, B)
          break
        case 7:
        case 8:
          add(T, L)
          break
      }
    }
  const adj = new Map()
  segs.forEach(([p, q], i) => {
    if (!adj.has(p)) adj.set(p, [])
    if (!adj.has(q)) adj.set(q, [])
    adj.get(p).push(i)
    adj.get(q).push(i)
  })
  const used = new Uint8Array(segs.length)
  const lines = []
  const walkFrom = (startKey) => {
    const keys = [startKey]
    let cur = startKey
    for (;;) {
      const next = adj.get(cur).find((i) => !used[i])
      if (next === undefined) break
      used[next] = 1
      const [p, q] = segs[next]
      cur = p === cur ? q : p
      keys.push(cur)
    }
    return keys
  }
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue
    // walk backwards to a chain end (loops come back to the start)
    const p = segs[i][0]
    let key = p
    let prev = i
    let guard = 0
    for (;;) {
      const other = adj.get(key).find((j) => j !== prev && !used[j])
      if (other === undefined || guard++ > 500000) break
      prev = other
      const [a, b] = segs[other]
      key = a === key ? b : a
      if (key === p) break
    }
    lines.push(walkFrom(key).map((k) => pt[k]))
  }
  return lines
}

export function rdp(pts, eps) {
  if (pts.length < 3) return pts
  const keep = new Uint8Array(pts.length)
  keep[0] = keep[pts.length - 1] = 1
  const stack = [[0, pts.length - 1]]
  while (stack.length) {
    const [s, e] = stack.pop()
    let md = 0
    let mi = -1
    const [x1, y1] = pts[s]
    const [x2, y2] = pts[e]
    const dx = x2 - x1
    const dy = y2 - y1
    const len = Math.hypot(dx, dy) || 1e-9
    for (let i = s + 1; i < e; i++) {
      const d =
        Math.abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / len
      if (d > md) {
        md = d
        mi = i
      }
    }
    if (md > eps) {
      keep[mi] = 1
      stack.push([s, mi], [mi, e])
    }
  }
  return pts.filter((_, i) => keep[i])
}

// polylines (grid units) -> compact relative path data in viewBox units (scale = grid->viewBox)
export function pathD(lines, scale = 1, eps = 0.35, minLen = 6) {
  const r = (n) => Math.round(n * scale * 10) / 10
  let d = ''
  for (const l of lines) {
    const s = rdp(l, eps / scale)
    let len = 0
    for (let i = 1; i < s.length; i++)
      len += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]) * scale
    if (len < minLen || s.length < 2) continue
    let px = r(s[0][0])
    let py = r(s[0][1])
    d += `M${px} ${py}`
    for (let i = 1; i < s.length; i++) {
      const x = r(s[i][0])
      const y = r(s[i][1])
      d += `l${+(x - px).toFixed(1)} ${+(y - py).toFixed(1)}`
      px = x
      py = y
    }
  }
  return d
}

export function blur(grid, w, h, passes = 1) {
  let a = grid
  for (let p = 0; p < passes; p++) {
    const b = new Float32Array(a.length)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let s = 0
        let n = 0
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx
            const yy = y + dy
            if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue
            const k = dx === 0 && dy === 0 ? 4 : dx === 0 || dy === 0 ? 2 : 1
            s += a[yy * w + xx] * k
            n += k
          }
        b[y * w + x] = s / n
      }
    a = b
  }
  return a
}

export function rng(seed) {
  let s = seed >>> 0 || 1
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function hashStr(str) {
  let h = 2166136261
  for (const c of str) {
    h ^= c.charCodeAt(0)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function noiseGrid(w, h, seed, { base = 3, octaves = 3 } = {}) {
  const r = rng(seed)
  const g = new Float32Array(w * h)
  let amp = 1
  let total = 0
  const sm = (t) => t * t * (3 - 2 * t)
  for (let o = 0; o < octaves; o++) {
    const cells = base * 2 ** o
    const cw = Math.ceil(cells) + 3
    const ch = Math.ceil(cells * (h / w)) + 3
    const lat = Array.from({ length: cw * ch }, () => r())
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const fx = (x / (w - 1)) * cells
        const fy = (y / (h - 1)) * cells * (h / w)
        const x0 = Math.floor(fx)
        const y0 = Math.floor(fy)
        const tx = sm(fx - x0)
        const ty = sm(fy - y0)
        const v = (xx, yy) => lat[yy * cw + xx]
        const top = v(x0, y0) * (1 - tx) + v(x0 + 1, y0) * tx
        const bot = v(x0, y0 + 1) * (1 - tx) + v(x0 + 1, y0 + 1) * tx
        g[y * w + x] += (top * (1 - ty) + bot * ty) * amp
      }
    total += amp
    amp *= 0.5
  }
  for (let i = 0; i < g.length; i++) g[i] /= total
  return g
}

// procedural contour paths in a 0 0 W H viewBox. index = every 4th level.
export function proceduralSvg({
  seed,
  w = 64,
  h = 36,
  W = 320,
  H = 180,
  levels = 12,
  base = 2.5,
  octaves = 3
}) {
  const g = blur(noiseGrid(w, h, seed, { base, octaves }), w, h, 1)
  let mn = Infinity
  let mx = -Infinity
  for (const v of g) {
    if (v < mn) mn = v
    if (v > mx) mx = v
  }
  let minor = ''
  let index = ''
  const sc = W / (w - 1)
  for (let i = 1; i < levels; i++) {
    const lv = mn + ((mx - mn) * i) / levels
    const d = pathD(contours(g, w, h, lv), sc, 0.4, 4)
    if (i % 4 === 0) index += d
    else minor += d
  }
  return { minor, index, W, H }
}
