import { inflateSync } from 'node:zlib'

// The text drawn on each page of a PDF made by react-pdf, in page order, read
// without a PDF viewer. The built-in fonts write characters as hex WinAnsi
// codes inside `[...] TJ`, and every page has one compressed content stream.
export function pdfPageTexts(bytes: Uint8Array): string[] {
  return pdfPageStrings(bytes).map((strings) => strings.join(''))
}

// The same, one string per drawn text run (`[...] TJ`), for asserting that a
// run such as a page number was drawn on its own.
export function pdfPageStrings(bytes: Uint8Array): string[][] {
  const buffer = Buffer.from(bytes)
  const text = buffer.toString('latin1')
  const pages: string[][] = []
  let at = 0

  while ((at = text.indexOf('stream\n', at)) >= 0) {
    const end = text.indexOf('endstream', at)
    let content: string | undefined

    try {
      content = inflateSync(buffer.subarray(at + 7, end)).toString('latin1')
    } catch {
      // not a compressed stream (an image, say)
    }
    at = end + 9

    if (content?.includes('BT')) {
      const lines = [...content.matchAll(/\[([^\]]*)\]\s*TJ/g)].map(
        ([, parts = '']) =>
          [...parts.matchAll(/<([0-9a-f]*)>/g)]
            .map(([, hex = '']) => Buffer.from(hex, 'hex').toString('latin1'))
            .join('')
      )

      pages.push(lines)
    }
  }

  return pages
}

// How many embedded images the PDF holds.
export function pdfImageCount(bytes: Uint8Array): number {
  return (
    Buffer.from(bytes).toString('latin1').split('/Subtype /Image').length - 1
  )
}
