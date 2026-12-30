import type { Block } from './blocks.ts'

// A table of contents is only worth showing for a body with this many headings.
export const minHeadingsForToc = 3

export type HeadingInfo = { id: string; level: 1 | 2 | 3 | 4; text: string }

// Ids are bounded, so a very long heading cannot make a very long id.
export const maxIdLength = 64

const trimDashes = (value: string) => value.replace(/^-+|-+$/g, '')

// Cuts at `max` characters, at a word boundary (a dash) when there is one.
function cut(slug: string, max: number): string {
  if (slug.length <= max) return slug

  const head = slug.slice(0, max)
  const dash = slug[max] === '-' ? max : head.lastIndexOf('-')

  return trimDashes(dash > 0 ? head.slice(0, dash) : head)
}

// Lower case, accents removed, anything but letters and digits as one dash,
// at most `maxIdLength` characters.
export function slugifyHeading(text: string): string {
  return cut(
    trimDashes(
      text
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
    ),
    maxIdLength
  )
}

const plain = (runs: Array<{ text: string }>) =>
  runs
    .map((run) => run.text)
    .join('')
    .trim()

// Ids the page itself uses (the skip link target) can never be a heading's.
const reserved = ['main']

// Every heading block with something to show, in reading order (columns and
// list items included), with a unique, URL-safe id: the slug of its text, then
// -2, -3 for repeats. The map is keyed by the block object, so the renderer
// and the table of contents always agree.
export function headingIds(blocks: Block[]): Map<Block, string> {
  const ids = new Map<Block, string>()
  const used = new Set(reserved)

  const visit = (list: Block[]) => {
    for (const block of list) {
      if (block.type === 'heading') {
        const text = plain(block.runs)

        if (!text) continue

        const base = slugifyHeading(text) || 'section'
        let id = base

        // the suffix is part of the length, so repeats stay within the bound
        for (let n = 2; used.has(id); n++) {
          const suffix = `-${n}`

          id = `${cut(base, maxIdLength - suffix.length)}${suffix}`
        }
        used.add(id)
        ids.set(block, id)
      } else if (block.type === 'columns') {
        for (const column of block.columns) visit(column.blocks)
      } else if (block.type === 'list') {
        for (const item of block.items) visit(item.children)
      }
    }
  }

  visit(blocks)
  return ids
}

export function collectHeadings(blocks: Block[]): HeadingInfo[] {
  return [...headingIds(blocks)].map(([block, id]) => {
    const heading = block as Extract<Block, { type: 'heading' }>

    return { id, level: heading.level, text: plain(heading.runs) }
  })
}
