import assert from 'node:assert/strict'
import test from 'node:test'

import { colorTokens } from '../theme/tokens.ts'
import { pdfColors } from './colors.ts'

// WCAG relative luminance and contrast ratio, written out here rather than
// imported, so the test does not use the code it checks.
function luminance(hex: string) {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const channel = parseInt(hex.slice(at, at + 2), 16) / 255

    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4
  })

  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const contrast = (a: string, b: string) => {
  const [high = 0, low = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x)

  return (high + 0.05) / (low + 0.05)
}
const onWhite = (hex: string) => contrast(hex, '#ffffff')

test('the PDF palette: near-black body, one slate green for titles and muted text, ember', () => {
  assert.equal(pdfColors.body, '#1a1a1a')
  assert.equal(pdfColors.title, '#4a5e53')
  assert.equal(pdfColors.muted, '#4a5e53')
  assert.equal(pdfColors.rule, '#4a5e53')
  assert.equal(pdfColors.ember, '#b95a26')
  // the green is the owner's own pick, not a site token (the site's muted text
  // is #4a6358, its mint #0e7a54, its text #12302a)
  for (const token of [
    colorTokens.light.muted,
    colorTokens.light.mintText,
    colorTokens.light.text
  ]) {
    assert.notEqual(pdfColors.title, token)
  }
})

test('every colour used for text has at least 4.5:1 contrast on white', () => {
  for (const hex of [pdfColors.body, pdfColors.title, pdfColors.ember]) {
    assert.ok(onWhite(hex) >= 4.5, `${hex} is ${onWhite(hex).toFixed(2)}:1`)
  }
  // the ratios the design notes quote
  assert.equal(onWhite(pdfColors.body).toFixed(1), '17.4')
  assert.equal(onWhite(pdfColors.title).toFixed(2), '6.96')
  assert.equal(onWhite(pdfColors.ember).toFixed(1), '4.6')
})

test('the green of the titles is not the black of the body text', () => {
  // The owner chose #4a5e53 themselves (a slate green like the header's). Its
  // exact contrast against the body text is 2.5006:1, so the floor is 2.4:1:
  // lower than the 3:1 the earlier, lighter green allowed, and not rounded up
  // to fit. Below 2.4 the green would stop standing out from the body.
  const ratio = contrast(pdfColors.title, pdfColors.body)

  assert.ok(ratio >= 2.4, `${ratio}`)
  assert.equal(ratio.toFixed(4), '2.5006')
})
