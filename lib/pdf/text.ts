import type { Block, RichRun } from '../notion/blocks.ts'
import { groupLines, type ResolvedLine } from '../recipes/ingredients.ts'
import { describeSection, toScalableSections } from '../recipes/display.ts'

// `scale.ts` writes these kitchen fractions; Helvetica has ¼ ½ ¾ only.
const fractions = new Map([
  ['⅛', '1/8'],
  ['⅓', '1/3'],
  ['⅔', '2/3'],
  ['⅜', '3/8'],
  ['⅝', '5/8'],
  ['⅞', '7/8']
])

// What the built-in Helvetica cannot draw: it only has the WinAnsi glyphs, which
// are Latin-1 plus the extras listed here (euro, quotes, dashes, bullet...).
// The `u` flag makes an emoji one match, so it is dropped whole.
const noGlyph = /[^\n\u0020-\u007E\u00A0-\u00FF€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/gu

// Anything Helvetica cannot draw is dropped, never left to print as a box.
export function pdfSafe(text: string): string {
  return text
    .normalize('NFC')
    .replace(
      /(\d?)([⅛⅓⅔⅜⅝⅞])/g,
      (_, digit: string, glyph: string) =>
        `${digit ? `${digit} ` : ''}${fractions.get(glyph)}`
    )
    .replace(/[\u2000-\u200a\u202f]/g, ' ')
    .replace(noGlyph, '')
    .replace(/ {2,}/g, ' ')
    .trim()
}

export type PdfListItem = { text: string; nested: boolean }

export type PdfBlock =
  | { type: 'heading'; level: 2 | 3 | 4; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; ordered: boolean; items: PdfListItem[] }

// Links are dropped: only the text of a run goes in, so no URL can reach a PDF.
const runsText = (runs: RichRun[]) =>
  pdfSafe(runs.map(({ text }) => text).join(''))

// An item, then its children one level down (a nested list's items, a
// paragraph's text).
function listItems(
  items: Extract<Block, { type: 'list' }>['items']
): PdfListItem[] {
  return items.flatMap(({ runs, children }) => [
    { text: runsText(runs), nested: false },
    ...children.flatMap((child) =>
      child.type === 'list'
        ? child.items.map(({ runs: childRuns }) => ({
            text: runsText(childRuns),
            nested: true
          }))
        : child.type === 'paragraph'
          ? [{ text: runsText(child.runs), nested: true }]
          : []
    )
  ])
}

// The document prints its own "Instructions" heading above the body, so the
// body's own leading one (the same word, any case) is not printed twice.
const isLeadingInstructions = (block: Block | undefined) =>
  block?.type === 'heading' &&
  runsText(block.runs).toLowerCase() === 'instructions'

export function bodyBlocks(blocks: Block[]): PdfBlock[] {
  const body = isLeadingInstructions(blocks[0]) ? blocks.slice(1) : blocks

  return body.flatMap((block): PdfBlock[] => {
    switch (block.type) {
      case 'heading': {
        const text = runsText(block.runs)
        const level = Math.min(4, Math.max(2, block.level)) as 2 | 3 | 4

        return text ? [{ type: 'heading', level, text }] : []
      }
      case 'paragraph': {
        const text = runsText(block.runs)

        return text ? [{ type: 'paragraph', text }] : []
      }
      case 'list': {
        const items = listItems(block.items).filter(({ text }) => text)

        return items.length > 0
          ? [{ type: 'list', ordered: block.ordered, items }]
          : []
      }
      default:
        return []
    }
  })
}

export interface IngredientText {
  group: string
  lines: string[]
}

// The recipe page's 1x text per line ("2 tbsp Butter, softened"), by group.
export function ingredientTexts(lines: ResolvedLine[]): IngredientText[] {
  return toScalableSections(groupLines(lines)).map((section) => {
    const { group, lines: described } = describeSection(section, 1)

    return {
      group: pdfSafe(group),
      lines: described.map(({ text, alternative }) =>
        pdfSafe(alternative ? `or ${text}` : text)
      )
    }
  })
}

// Beside a 150 pt photo the title column is about 318 pt wide, and a 24 pt bold
// Helvetica character averages roughly 14.4 pt, so a line holds about 22
// characters. The estimate wraps words greedily at that width; a title that
// needs more than four lines lets the photo move below the header instead.
const titleLineWidth = 318
const titleCharWidth = 14.4
const maxLinesBesidePhoto = 4

export function photoBesideTitle(title: string): boolean {
  const capacity = Math.floor(titleLineWidth / titleCharWidth)
  let lines = 1
  let used = 0

  for (const word of title.split(/\s+/).filter(Boolean)) {
    const needed = used === 0 ? word.length : used + 1 + word.length

    if (used > 0 && needed > capacity) {
      lines += Math.ceil(word.length / capacity)
      used = word.length % capacity || capacity
    } else {
      used = needed
    }
  }

  return lines <= maxLinesBesidePhoto
}
