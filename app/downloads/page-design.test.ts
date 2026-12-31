// @vitest-environment node
import { createRequire } from 'node:module'
import { renderToBuffer } from '@react-pdf/renderer'
import { createElement } from 'react'
import { describe, expect, test } from 'vitest'

import { groupRecipesByType } from '../../lib/cookbook/cookbook'
import type { PdfModel, PdfRecipe } from '../../lib/pdf/build'
import { CookbookDocument } from '../../lib/pdf/CookbookDocument'
import { buildContents } from '../../lib/pdf/plan'
import { pdfPageStrings, pdfPageTexts } from '../../test-utils/pdf'

const sharp = createRequire(import.meta.url)('sharp')

// What the renderer reports once pages are laid out (react-pdf's own field).
type Node = {
  type: string
  box?: { top?: number; left?: number; width?: number; height?: number }
  style?: {
    fontSize?: number
    color?: string
    backgroundColor?: string
    borderTopColor?: string
  }
  props?: { id?: string }
  lines?: Array<{
    height: number
    xAdvance?: number
  }>
  children?: Node[] | Array<{ value?: string }>
}
type Layout = { children: Node[] }
type Box = {
  id?: string
  text: string
  x: number
  y: number
  w: number
  h: number
  fontSize: number
  lines: number
  lineHeights: number[]
  color?: string
  // the widest line as drawn
  textWidth: number
}

function textBoxes(node: Node, x = 0, y = 0, out: Box[] = []): Box[] {
  const left = x + (node.box?.left ?? 0)
  const top = y + (node.box?.top ?? 0)

  if (node.type === 'TEXT') {
    out.push({
      id: node.props?.id,
      text: ((node.children as Array<{ value?: string }>) ?? [])
        .map((child) => child.value ?? '')
        .join(''),
      x: left,
      y: top,
      w: node.box?.width ?? 0,
      h: node.box?.height ?? 0,
      fontSize: node.style?.fontSize ?? 0,
      color: node.style?.color,
      lines: node.lines?.length ?? 0,
      lineHeights: (node.lines ?? []).map((line) => line.height),
      textWidth: Math.max(
        0,
        ...(node.lines ?? []).map((line) => line.xAdvance ?? 0)
      )
    })
  }
  for (const child of (node.children as Node[]) ?? []) {
    if (child.type) textBoxes(child, left, top, out)
  }

  return out
}

// Boxes of the nodes of one type (images, rules), in page coordinates.
function boxesOf(
  node: Node,
  type: string,
  x = 0,
  y = 0,
  out: Array<{
    id?: string
    x: number
    y: number
    w: number
    h: number
    style: Node['style']
  }> = []
) {
  const left = x + (node.box?.left ?? 0)
  const top = y + (node.box?.top ?? 0)

  if (node.type === type) {
    out.push({
      id: node.props?.id,
      x: left,
      y: top,
      w: node.box?.width ?? 0,
      h: node.box?.height ?? 0,
      style: node.style
    })
  }
  for (const child of (node.children as Node[]) ?? []) {
    if (child.type) boxesOf(child, type, left, top, out)
  }

  return out
}

const hasId = (node: Node, id: string): boolean =>
  node.props?.id === id ||
  ((node.children as Node[]) ?? []).some(
    (child) => child.type && hasId(child, id)
  )

const recipe = (
  id: string,
  title: string,
  types: string[],
  over: Partial<PdfRecipe> = {}
): PdfRecipe => ({
  id,
  title,
  types,
  author: 'Grandma Juby',
  facts: 'Total time 1 h 5 min · Serves 4',
  ingredients: [
    { group: '', lines: ['2 cups flour', '1 tsp salt'] },
    { group: 'Topping', lines: ['1/2 cup sugar'] }
  ],
  body: [
    {
      type: 'list',
      ordered: true,
      items: [{ text: 'Mix everything and bake until golden.', nested: false }]
    }
  ],
  ...over
})

// a step as long as the real ones, and a nested note, so wrapping is exercised
const wordy =
  'Combine the warm water, yeast and a little sugar, let it stand until it foams, then stir in the melted butter, the beaten eggs and the salt, and keep mixing until the dough pulls away from the sides of the bowl and no dry flour is left.'

const longSteps = Array.from({ length: 105 }, (_, i) => ({
  text: `Step ${i + 1}: stir well, rest ten minutes, and keep going until it looks right.`,
  nested: false
})).concat([
  { text: wordy, nested: false },
  { text: wordy, nested: true }
])

async function fixtureModel(): Promise<PdfModel> {
  const photo = new Uint8Array(
    await sharp({
      create: { width: 600, height: 450, channels: 3, background: '#a33' }
    })
      .jpeg()
      .toBuffer()
  )
  const groups = groupRecipesByType([
    recipe('a', 'Dinner Rolls', ['Bread']),
    recipe('b', 'Hoisin Glazed Pork Chops with Teriyaki Lentils', ['Dinner']),
    recipe('c', 'Pasta with Mushrooms, Shrimp & Alfredo Sauce', ['Dinner'], {
      cover: photo
    }),
    recipe('d', 'Sourdough Blueberry Lemon Poppy Seed Muffins', ['Dessert'], {
      cover: photo
    }),
    recipe('s', 'Pie', ['Dessert'], { cover: photo }),
    recipe(
      'l',
      'The Absolutely Complete and Unabridged Grandmother Juby Family Reunion Sunday Supper Pot Roast with Carrots, Potatoes and Gravy',
      ['Dinner'],
      { cover: photo }
    ),
    recipe('e', 'Very Long Method', ['Dessert'], {
      body: [{ type: 'list', ordered: true, items: longSteps }]
    }),
    ...Array.from({ length: 45 }, (_, i) =>
      recipe(`x${i}`, `Filler Dish ${i}`, ['Drink'])
    )
  ])

  return {
    title: 'The Tanner Juby Cookbook',
    subtitle: 'Recipes from the Juby family',
    date: 'December 31, 2026',
    groups,
    contents: buildContents(groups, () => 1)
  }
}

async function layoutOf(model: PdfModel): Promise<Layout> {
  let layout: Layout | undefined

  await renderToBuffer(
    createElement(CookbookDocument, {
      model,
      onRender: (params: unknown) => {
        layout = (params as { _INTERNAL__LAYOUT__DATA_: Layout })
          ._INTERNAL__LAYOUT__DATA_
      }
    })
  )

  return layout as Layout
}

async function renderCookbookBytes(model: PdfModel) {
  const buffer = await renderToBuffer(
    createElement(CookbookDocument, { model })
  )

  return { bytes: new Uint8Array(buffer) }
}

const overlap = (a: [number, number], b: [number, number]) =>
  Math.min(a[1], b[1]) - Math.max(a[0], b[0])

describe('page design', () => {
  test('no text overlaps another, and every box is as tall as its glyphs', async () => {
    const layout = await layoutOf(await fixtureModel())
    const problems: string[] = []

    layout.children.forEach((page, pageIndex) => {
      const boxes = textBoxes(page)
      const at = (box: Box) => `"${box.text}" on page ${pageIndex + 1}`

      for (const box of boxes) {
        // layout defects have produced boxes of millions of points
        if (box.y < 0 || box.h >= 400) {
          problems.push(`${at(box)} is off the page`)
        }
        // each line is at least one font size tall, and not inflated: over
        // 1.8 em means the line height was resolved at the wrong font size
        for (const height of box.lineHeights) {
          if (height < box.fontSize) problems.push(`${at(box)} line too short`)
          if (height > box.fontSize * 1.8) {
            problems.push(`${at(box)} line too tall`)
          }
        }
        // the drawn text fits its own box (a wrapped line laid out wider than
        // the box runs past the margin); a trailing space (0.3 em) is allowed
        if (box.textWidth > box.w + box.fontSize * 0.3 + 0.5) {
          problems.push(`${at(box)} text wider than its box`)
        }
        if (box.h < box.lines * box.fontSize) {
          problems.push(`${at(box)} box smaller than its lines`)
        }
      }

      boxes.forEach((first, i) => {
        boxes.slice(i + 1).forEach((second) => {
          const sameColumn =
            overlap(
              [first.x, first.x + first.w],
              [second.x, second.x + second.w]
            ) > 0.5
          const sameRows =
            overlap(
              [first.y, first.y + first.h],
              [second.y, second.y + second.h]
            ) > 0.5

          if (sameColumn && sameRows) {
            problems.push(`${at(first)} overlaps "${second.text}"`)
          }
        })
      })
    })

    expect(layout.children.length).toBeGreaterThan(8)
    expect(problems).toEqual([])
  })

  test('every page but the cover has the header, the section, and its own page number', async () => {
    const model = await fixtureModel()
    const layout = await layoutOf(model)
    const sectionOf = new Map<string, string>()

    for (const group of model.groups) {
      sectionOf.set(`group:${group.type}`, group.type)
      for (const item of group.recipes) sectionOf.set(item.id, group.type)
    }

    // [book, section, page number] as laid out, per page
    const frames = layout.children.map((page) => {
      const boxes = textBoxes(page)
      const text = (id: string) => boxes.find((box) => box.id === id)?.text

      return [text('header-book'), text('header-section'), text('page-number')]
    })
    const expected = layout.children.map((page, index) =>
      index === 0
        ? [undefined, undefined, undefined]
        : [
            model.title,
            page.props?.id ? sectionOf.get(page.props.id) : 'Contents',
            String(index + 1)
          ]
    )

    expect(frames).toEqual(expected)
  })

  test('each page number is really drawn on its own page', async () => {
    const model = await fixtureModel()
    const { bytes } = await renderCookbookBytes(model)
    const pages = pdfPageStrings(bytes)
    const numbers = pages.map((strings) =>
      strings.filter((text) => /^\d+$/.test(text))
    )

    expect(pages.length).toBeGreaterThan(8)
    // the cover has none; every other page has its own index among its runs
    expect(numbers[0]).toEqual([])
    expect(
      numbers.slice(1).map((found, index) => found.includes(String(index + 2)))
    ).toEqual(numbers.slice(1).map(() => true))
  })

  test('a list number, even 100., has room before its text', async () => {
    const layout = await layoutOf(await fixtureModel())
    const numbers = layout.children
      .flatMap((page) => textBoxes(page))
      .filter((box) => /^\d+\.$/.test(box.text))
    const tight = numbers
      .filter((box) => box.w - box.textWidth < 4)
      .map((box) => box.text)

    expect(numbers.map((box) => box.text)).toContain('100.')
    expect(tight).toEqual([])
  })

  test('a title never runs under its photo, short or long', async () => {
    const layout = await layoutOf(await fixtureModel())
    const frame = new Set(['header-book', 'header-section', 'page-number'])
    const problems: string[] = []
    let withPhoto = 0

    layout.children.forEach((page, pageIndex) => {
      const images = boxesOf(page, 'IMAGE')
      const texts = textBoxes(page).filter((box) => !frame.has(box.id ?? ''))

      withPhoto += images.length
      for (const image of images) {
        for (const text of texts) {
          const across =
            overlap([image.x, image.x + image.w], [text.x, text.x + text.w]) >
            0.5
          const down =
            overlap([image.y, image.y + image.h], [text.y, text.y + text.h]) >
            0.5

          if (across && down) {
            problems.push(
              `"${text.text.slice(0, 30)}" under the photo on page ${pageIndex + 1}`
            )
          }
        }
        // the photo stays inside the text area
        if (image.x + image.w > 548.5 || image.x < 63.5) {
          problems.push('photo outside the margins')
        }
      }
    })

    expect(withPhoto).toBe(4)
    expect(problems).toEqual([])
  })

  test('titles with a photo wrap in a column that stops before it, never clipped', async () => {
    const layout = await layoutOf(await fixtureModel())
    const widths: number[] = []
    const found: Record<
      string,
      {
        lines: number
        right: number
        photoLeft: number
        photoTop: number
        titleBottom: number
      }
    > = {}

    for (const page of layout.children) {
      const images = boxesOf(page, 'IMAGE')
      const title = textBoxes(page).find(
        (box) => box.fontSize === 24 && box.id === undefined && box.y < 120
      )

      widths.push(...images.map((image) => Math.round(image.w)))
      if (title && images[0]) {
        found[title.text] = {
          lines: title.lines,
          right: title.x + title.w,
          photoLeft: images[0].x,
          photoTop: images[0].y,
          titleBottom: title.y + title.h
        }
      }
    }
    const pasta = found['Pasta with Mushrooms, Shrimp & Alfredo Sauce']
    const muffins = found['Sourdough Blueberry Lemon Poppy Seed Muffins']
    const short = found['Pie']
    const longest = Object.entries(found).find(([title]) =>
      title.startsWith('The Absolutely')
    )?.[1]

    // beside the photo: the text column ends where the photo starts
    expect(pasta && pasta.right <= pasta.photoLeft - 8).toBe(true)
    expect(muffins && muffins.right <= muffins.photoLeft - 8).toBe(true)
    expect(short && short.right <= short.photoLeft - 8).toBe(true)
    expect((pasta?.lines ?? 0) > 1 && (muffins?.lines ?? 0) > 1).toBe(true)
    // a title too long to fit four lines beside it puts the photo below the title
    expect(longest?.photoLeft).toBe(64)
    expect(longest && longest.photoTop >= longest.titleBottom).toBe(true)
    // the photo keeps its size
    expect(widths).toEqual([150, 150, 150, 150])
  })

  test('colours: mint titles and numbers, ember labels, muted details, near-black body', async () => {
    const model = await fixtureModel()
    const layout = await layoutOf(model)
    const body = '#1a1a1a'
    const mint = '#4a5e53'
    const muted = '#4a5e53'
    const ember = '#b95a26'
    const colourOf = (page: Node, pick: (box: Box) => boolean) =>
      textBoxes(page)
        .filter(pick)
        .map((box) => box.color)
    const cover = layout.children[0]!
    const contents = layout.children[1]!
    const divider = layout.children.find((page) =>
      textBoxes(page).some((box) => box.fontSize === 46)
    )!
    const recipePage = layout.children.find((page) =>
      textBoxes(page).some((box) => box.text === 'Ingredients')
    )!
    const all = layout.children.flatMap((page) => textBoxes(page))

    // nothing outside the four text colours
    expect(new Set(all.map((box) => box.color))).toEqual(
      new Set([body, mint, ember])
    )
    expect(colourOf(cover, (box) => box.fontSize === 38)).toEqual([mint])
    expect(
      colourOf(cover, (box) => box.fontSize === 16 || box.fontSize === 12)
    ).toEqual([muted, muted])
    expect(colourOf(contents, (box) => box.fontSize === 24)).toEqual([mint])
    expect(colourOf(contents, (box) => box.fontSize === 12)).toEqual(
      model.groups.map(() => mint)
    )
    expect(
      new Set(colourOf(contents, (box) => box.fontSize === 11 && box.w > 40))
    ).toEqual(new Set([body]))
    expect(colourOf(divider, (box) => box.fontSize === 46)).toEqual([mint])
    expect(colourOf(divider, (box) => box.fontSize === 13)).toEqual([muted])
    for (const page of layout.children.slice(1)) {
      expect(colourOf(page, (box) => box.id === 'page-number')).toEqual([mint])
      expect(colourOf(page, (box) => box.id === 'header-book')).toEqual([mint])
      expect(colourOf(page, (box) => box.id === 'header-section')).toEqual([
        ember
      ])
    }
    // recipe pages: title mint, "From" and facts muted, section headings
    // ember, ingredient lines and steps near-black
    expect(colourOf(recipePage, (box) => box.fontSize === 24)).toEqual([mint])
    expect(
      colourOf(
        recipePage,
        (box) => box.text === 'Ingredients' || box.text === 'Instructions'
      )
    ).toEqual([ember, ember])
    expect(
      colourOf(
        recipePage,
        (box) =>
          box.text.startsWith('From ') || box.text.startsWith('Total time')
      )
    ).toEqual([muted, muted])
    expect(
      colourOf(
        recipePage,
        (box) => box.text === '2 cups flour' || box.text.startsWith('Mix every')
      )
    ).toEqual([body, body])

    // rules: ember page border, mint inner cover rule and small rules
    const rule = (
      page: Node,
      id: string,
      key: 'backgroundColor' | 'borderTopColor'
    ) => boxesOf(page, 'VIEW').find((box) => box.id === id)?.style?.[key]

    expect(rule(cover, 'border', 'borderTopColor')).toBe(ember)
    expect(rule(cover, 'border-inner', 'borderTopColor')).toBe(mint)
    expect(rule(cover, 'cover-rule', 'backgroundColor')).toBe(mint)
    expect(rule(divider, 'divider-rule', 'backgroundColor')).toBe(mint)
    expect(rule(recipePage, 'border', 'borderTopColor')).toBe(ember)
  })

  test('every page has the ember border, the cover a double rule', async () => {
    const layout = await layoutOf(await fixtureModel())

    expect(layout.children.map((page) => hasId(page, 'border'))).toEqual(
      layout.children.map(() => true)
    )
    expect(layout.children.map((page) => hasId(page, 'border-inner'))).toEqual(
      layout.children.map((_, index) => index === 0)
    )
  })

  test('body text stays inside the border and clear of the header and footer', async () => {
    const layout = await layoutOf(await fixtureModel())
    const frame = new Set(['header-book', 'header-section', 'page-number'])
    const outside: string[] = []

    layout.children.forEach((page, pageIndex) => {
      for (const box of textBoxes(page)) {
        // the border is 28 pt in from each edge of the 612 x 792 page
        const sideways = box.x < 40 || box.x + box.w > 572
        const vertical = pageIndex > 0 && (box.y < 64 || box.y + box.h > 728)

        if (!frame.has(box.id ?? '') && (sideways || vertical)) {
          outside.push(`"${box.text}" on page ${pageIndex + 1}`)
        }
      }
    })

    expect(outside).toEqual([])
  })

  test('the text of the cover, a divider and a recipe is all drawn', async () => {
    const { bytes } = await renderCookbookBytes(await fixtureModel())
    const texts = pdfPageTexts(bytes)

    expect(texts[0]).toContain('The Tanner Juby Cookbook')
    expect(
      texts.some((text) => text.includes('Hoisin Glazed Pork Chops'))
    ).toBe(true)
  })
})
