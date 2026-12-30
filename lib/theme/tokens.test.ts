import assert from 'node:assert/strict'
import test from 'node:test'

import { colorTokens, photoOpacity, topoOpacity } from './tokens.ts'

// WCAG 2.x contrast, written out here (not imported) so the test does not share
// an implementation with the code it checks.
function channel(value: number) {
  const s = value / 255

  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}

function luminance(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16)

  return (
    0.2126 * channel(n >> 16) +
    0.7152 * channel((n >> 8) & 255) +
    0.0722 * channel(n & 255)
  )
}

function ratio(a: string, b: string) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)

  return (light! + 0.05) / (dark! + 0.05)
}

const { light, dark } = colorTokens

test('the ratio helper matches known values', () => {
  assert.equal(ratio('#000000', '#ffffff').toFixed(2), '21.00')
  // from docs/design/step13-options.html: 2.96:1 today, 5.81:1 after the change
  assert.equal(ratio('#868e96', '#eef3ee').toFixed(2), '2.96')
  assert.equal(ratio('#4a6358', '#eef3ee').toFixed(2), '5.81')
})

test('muted text reads at 4.5:1 or more on the page and the card, in both modes', () => {
  assert.equal(light.muted, '#4a6358')
  assert.equal(dark.muted, '#9bb0a3')

  for (const mode of [light, dark]) {
    assert.ok(ratio(mode.muted, mode.body) >= 4.5, `${mode.muted} on body`)
    assert.ok(ratio(mode.muted, mode.card) >= 4.5, `${mode.muted} on card`)
  }
})

test('chip text reads at 4.5:1 or more on every chip fill, in both modes', () => {
  for (const mode of [light, dark]) {
    for (const chip of [mode.chip, mode.chipCyan, mode.chipEmber]) {
      assert.ok(
        ratio(chip.text, chip.fill) >= 4.5,
        `${chip.text} on ${chip.fill}`
      )
      // the hover fill must keep the text readable too
      assert.ok(
        ratio(chip.text, chip.hover) >= 4.5,
        `${chip.text} on hover ${chip.hover}`
      )
    }
  }
})

test('dark chip fills stand out from the card by at least 1.5:1', () => {
  assert.equal(dark.chip.fill, '#2f5a45')
  assert.equal(dark.chip.text, '#e6f5ec')

  for (const chip of [dark.chip, dark.chipCyan, dark.chipEmber]) {
    assert.ok(ratio(chip.fill, dark.card) >= 1.5, `${chip.fill} on card`)
  }
})

test('the selected chip is solid mint with dark ink, readable and clear of the card', () => {
  assert.equal(dark.selected.fill, '#49e9a6')
  assert.equal(dark.selected.text, '#04231a')
  assert.ok(ratio(dark.selected.text, dark.selected.fill) >= 4.5)
  assert.ok(ratio(dark.selected.fill, dark.card) >= 3)
})

test('small orange and cyan text on the light page and card reads at 4.5:1 or more', () => {
  assert.equal(light.emberText, '#8f441b')
  assert.equal(light.cyanText, '#0a6c82')

  for (const text of [light.emberText, light.cyanText]) {
    assert.ok(ratio(text, light.body) >= 4.5, `${text} on body`)
    assert.ok(ratio(text, light.card) >= 4.5, `${text} on card`)
  }
})

test('accent text reads on the dark page and card', () => {
  for (const text of [dark.emberText, dark.cyanText, dark.mintText]) {
    assert.ok(ratio(text, dark.body) >= 4.5, `${text} on body`)
    assert.ok(ratio(text, dark.card) >= 4.5, `${text} on card`)
  }
})

test('the four tile colours have large text (an emoji or an initial) readable at 3:1 in both modes', () => {
  for (const mode of [light, dark]) {
    assert.equal(mode.cover.length, 4)

    for (const tile of mode.cover) {
      assert.ok(ratio(tile.fg, tile.bg) >= 3, `${tile.fg} on ${tile.bg}`)
    }
  }
  // the palette from the approved options page
  assert.deepEqual(dark.cover[2], { bg: '#45332a', fg: '#e0966f' })
  assert.deepEqual(light.cover[1], { bg: '#cde3ea', fg: '#0a6c82' })
})

test('photos are slightly transparent, and hero text still reads on the lightest photo area', () => {
  assert.equal(photoOpacity, 0.88)

  // a white photo over the light page blends to at most this colour
  const mix = (channel: number) =>
    Math.round(photoOpacity * 255 + (1 - photoOpacity) * channel)
  const body = Number.parseInt(light.body.slice(1), 16)
  const blended = `#${[body >> 16, (body >> 8) & 255, body & 255]
    .map((channel) => mix(channel).toString(16).padStart(2, '0'))
    .join('')}`

  // hero text: the headline is the page text colour, the rest is the muted token
  assert.ok(ratio(light.muted, blended) >= 4.5, `${light.muted} on ${blended}`)
  assert.ok(ratio('#12302a', blended) >= 4.5)
})

// The topographic lines and the pins sit behind the page text. Their worst case
// is a pin label crossing a contour line: both layers over the page colour.
function blend(background: string, foreground: string, alpha: number) {
  const channels = (hex: string) => {
    const n = Number.parseInt(hex.slice(1), 16)

    return [n >> 16, (n >> 8) & 255, n & 255]
  }
  const [b, f] = [channels(background), channels(foreground)]

  return `#${b
    .map((value, i) =>
      Math.round(value * (1 - alpha) + f[i]! * alpha)
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`
}

const together = (a: number, b: number) => 1 - (1 - a) * (1 - b)

test('the topo opacities are the chosen constants', () => {
  assert.deepEqual(topoOpacity, {
    page: 0.07,
    hero: 0.12,
    pins: 0.125,
    caption: 0.125
  })
  // clearly stronger than the lines (the developer asked for about 2x), but at 2x
  // and above muted text drops under 4.5:1 where a label crosses a line
  // (0.14 gives 4.44 in light and 4.39 in dark): 0.125 is the best that keeps it
  assert.ok(topoOpacity.pins >= topoOpacity.page * 1.75)
})

test('page text stays readable over the lines, and over a pin label crossing a line, in both modes', () => {
  for (const [name, mode] of Object.entries({ light, dark })) {
    const cases = {
      'no lines': mode.body,
      lines: blend(mode.body, mode.topoLine, topoOpacity.page),
      'lines and pins': blend(
        mode.body,
        mode.topoLine,
        together(topoOpacity.page, topoOpacity.pins)
      ),
      caption: blend(
        mode.body,
        mode.topoLine,
        together(topoOpacity.page, topoOpacity.caption)
      ),
      hero: blend(mode.body, mode.topoLine, topoOpacity.hero)
    }

    for (const [label, background] of Object.entries(cases)) {
      // muted text (dimmed) at least 4.5:1, body text well above it
      assert.ok(
        ratio(mode.muted, background) >= 4.5,
        `${name} muted on ${label}: ${ratio(mode.muted, background).toFixed(2)}`
      )
      assert.ok(
        ratio(mode.text, background) >= 7,
        `${name} text on ${label}: ${ratio(mode.text, background).toFixed(2)}`
      )
    }
  }
})
