// Draws one place's pins as an SVG with the same viewBox as the terrain file:
// a small marker and a label for each pin, the label's text outlined to paths
// (an SVG used as a CSS mask is an image and cannot load web fonts). Pure and
// deterministic: the same pins give the same bytes.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import * as fontkit from 'fontkit'

import { pinLabel } from '../../lib/topo/pins.ts'
import { mapSize, pinPosition } from '../../lib/topo/topo.ts'

const fontFile = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2'
)

// viewBox units: about 9 to 10 CSS px at common viewports (the map is scaled about 3x)
const fontSize = 3.1
const tracking = 0.25
const markerGap = 2.4
// markers are thin outlines (viewBox units)
const markerStroke = 0.3

export function loadFont() {
  return fontkit.create(readFileSync(fontFile))
}

const num = (value) => String(+value.toFixed(1))

// A glyph's outline in font units (integers), as compact relative path data.
function glyphData(glyph) {
  let cx = 0
  let cy = 0
  // a closed outline returns to where it started, which the next one is relative to
  let startX = 0
  let startY = 0
  let out = ''

  for (const { command, args } of glyph.path.commands) {
    const letter = {
      moveTo: 'm',
      lineTo: 'l',
      quadraticCurveTo: 'q',
      bezierCurveTo: 'c'
    }[command]

    if (!letter) {
      out += 'z'
      cx = startX
      cy = startY
      continue
    }
    // each coordinate pair is relative to the point the command started from
    const deltas = args.map(
      (v, i) => Math.round(v) - Math.round(i % 2 === 0 ? cx : cy)
    )

    out += letter + deltas.join(' ').replace(/ -/g, '-')
    cx = args.at(-2)
    cy = args.at(-1)
    if (command === 'moveTo') {
      startX = cx
      startY = cy
    }
  }
  return out
}

const advance = (font, glyph) => Math.round(glyph.advanceWidth)
const trackingUnits = (font) =>
  Math.round((tracking / fontSize) * font.unitsPerEm)

// The width of a label in viewBox units, so labels on the right half can end at their marker.
function labelWidth(font, text) {
  const glyphs = font.layout(text).glyphs
  const units =
    glyphs.reduce((sum, glyph) => sum + advance(font, glyph), 0) +
    trackingUnits(font) * (glyphs.length - 1)

  return (units * fontSize) / font.unitsPerEm
}

// peaks: a triangle, passes: a diamond, towns: a square, ski areas: a ring (all thin outlines)
function markerPath(kind, x, y) {
  if (kind === 'peak') {
    return `M${num(x)} ${num(y - 1.4)}L${num(x + 1.2)} ${num(y + 0.8)}L${num(x - 1.2)} ${num(y + 0.8)}Z`
  }
  if (kind === 'pass') {
    return `M${num(x)} ${num(y - 1.1)}L${num(x + 1.1)} ${num(y)}L${num(x)} ${num(y + 1.1)}L${num(x - 1.1)} ${num(y)}Z`
  }

  if (kind === 'place') {
    return `M${num(x - 0.9)} ${num(y - 0.9)}h1.8v1.8h-1.8Z`
  }

  return `M${num(x - 1)} ${num(y)}a1 1 0 1 0 2 0a1 1 0 1 0 -2 0Z`
}

// Where a pin's label starts: labels on the right half end at their marker, so
// they stay on the map.
function labelStart(x, text, font) {
  return x < mapSize.width / 2
    ? x + markerGap
    : x - markerGap - labelWidth(font, text)
}

// The rectangle a pin takes on the map (marker and label), in viewBox units.
export function labelBox(place, pin, font) {
  const { x, y } = pinPosition(place, pin.lat, pin.lon)
  const text = pinLabel(pin)
  const start = labelStart(x, text, font)
  const width = labelWidth(font, text)
  const left = Math.min(start, x - 1.5)
  const right = Math.max(start + width, x + 1.5)

  return {
    x0: left,
    x1: right,
    y0: y - fontSize,
    y1: y + fontSize
  }
}

// Whether two boxes touch or come within a unit of each other.
export function boxesOverlap(a, b, padding = 1) {
  return (
    a.x0 - padding < b.x1 &&
    b.x0 - padding < a.x1 &&
    a.y0 - padding < b.y1 &&
    b.y0 - padding < a.y1
  )
}

export function buildPinsSvg(place, pins, font) {
  const scale = fontSize / font.unitsPerEm
  const defs = new Map()
  const groups = pins.map((pin) => {
    const { x, y } = pinPosition(place, pin.lat, pin.lon)
    const text = pinLabel(pin)
    const start = labelStart(x, text, font)
    const name = pin.name.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
    let cursor = 0
    let uses = ''

    for (const glyph of font.layout(text).glyphs) {
      const id = `g${glyph.id}`

      if (glyph.path.commands.length > 0) {
        defs.set(id, glyphData(glyph))
        uses += `<use href="#${id}"${cursor ? ` x="${cursor}"` : ''}/>`
      }
      cursor += advance(font, glyph) + trackingUnits(font)
    }

    // the label is a group in font units, scaled and flipped (font y is up)
    return (
      `<g data-pin="${name}">` +
      `<path d="${markerPath(pin.kind, x, y)}" fill="none" stroke="currentColor" stroke-width="${markerStroke}"/>` +
      `<g transform="translate(${num(start)} ${num(y + fontSize * 0.35)}) scale(${+scale.toFixed(5)} ${+(-scale).toFixed(5)})">${uses}</g>` +
      `</g>`
    )
  })
  const defsSvg = [...defs]
    .map(([id, d]) => `<path id="${id}" d="${d}"/>`)
    .join('')

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${mapSize.width} ${mapSize.height}" fill="currentColor">` +
    `<defs>${defsSvg}</defs>` +
    groups.join('') +
    `</svg>\n`
  )
}
