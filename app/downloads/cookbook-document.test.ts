// @vitest-environment node
import { createRequire } from 'node:module'
import { randomBytes } from 'node:crypto'

import { describe, expect, test } from 'vitest'

import type { Block } from '../../lib/notion/blocks'
import type { Ingredient, Recipe, RecipeLine } from '../../lib/notion/types'
import {
  buildEdition,
  sizeLimit,
  type EditionData,
  type PdfModel
} from '../../lib/pdf/build'
import { editions } from '../../lib/pdf/editions'
import { prepareCover } from '../../lib/pdf/cover'
import { renderCookbook } from '../../lib/pdf/render'
import { pdfImageCount, pdfPageTexts } from '../../test-utils/pdf'

// the project's pattern for sharp in tests (see lib/topo/displace.test.ts)
const sharp = createRequire(import.meta.url)('sharp')

const all = editions[0]!
const now = new Date('2026-12-31T12:00:00Z')

const recipe = (n: number, over: Partial<Recipe> = {}): Recipe => ({
  id: `r${n}`,
  title: `Recipe ${String(n).padStart(3, '0')}`,
  slug: `r${n}`,
  overview: '',
  types: ['Dinner'],
  tags: [],
  yield: '',
  originalAuthor: 'Grandma Juby',
  hasCover: false,
  featured: false,
  dateAdded: '2026-01-01',
  lastEditedTime: '2026-01-01T00:00:00.000Z',
  servings: 4,
  totalMinutes: 65,
  ...over
})

const steps = (count: number, ending = ''): Block[] => [
  {
    type: 'list',
    ordered: true,
    items: Array.from({ length: count }, (_, i) => ({
      runs: [
        { text: `Step ${i + 1}: stir well, then rest 10 minutes ${ending}` }
      ],
      children: []
    }))
  }
]

// A smooth gradient with a little noise: closer to a food photo than pure noise.
async function photo(seed: number) {
  const pixels = Buffer.alloc(1600 * 1200 * 3)

  for (let i = 0; i < pixels.length; i += 1) {
    const x = (i / 3) % 1600
    pixels[i] = (x / 8 + seed * 20 + (i % 7) * 3) % 256
  }

  return sharp(pixels, { raw: { width: 1600, height: 1200, channels: 3 } })
    .jpeg({ quality: 90 })
    .toBuffer()
}

const flour: Ingredient = {
  id: 'flour',
  name: 'Flour',
  category: '',
  aliases: []
}
const line = (recipeId: string, order: number): RecipeLine => ({
  id: `${recipeId}-${order}`,
  recipeId,
  ingredientId: 'flour',
  group: order > 2 ? 'Topping' : '',
  order,
  quantity: 1.333,
  unit: 'cup',
  variant: '',
  note: 'sifted',
  scales: true,
  alternative: false,
  raw: ''
})

const deps = {
  render: renderCookbook,
  shrinkCover: async (bytes: Uint8Array, width: number) =>
    (await prepareCover(bytes, width)).data,
  now
}

describe('the cookbook document', () => {
  const recipes = [
    recipe(1, { title: 'Pancakes', types: ['Breakfast'] }),
    recipe(2, { title: 'Long Lasagna', types: ['Dinner'], hasCover: true }),
    recipe(3, { title: 'Meatloaf', types: ['Dinner'] }),
    recipe(4, { title: 'Brownies', types: ['Dessert'], totalMinutes: 45 }),
    recipe(5, { title: 'Mystery Dish', types: [], originalAuthor: '' }),
    recipe(6, { title: 'Dinner Rolls', types: ['Bread', 'Dinner'] }),
    recipe(7, { title: 'Lemonade', types: ['Drink'] })
  ]
  const data = async (): Promise<EditionData> => ({
    recipes,
    lines: recipes.flatMap(({ id }) => [line(id, 1), line(id, 3)]),
    ingredients: [flour],
    bodies: new Map([
      ['r2', steps(70)],
      [
        'r1',
        [
          { type: 'heading', level: 2, runs: [{ text: 'Notes 🍪' }] },
          {
            type: 'paragraph',
            runs: [
              { text: 'Bake at 350° for ⅓ hour. ' },
              { text: 'see', href: 'https://www.notion.so/x' }
            ]
          }
        ]
      ]
    ]),
    covers: new Map([['r2', await photo(1)]])
  })

  test('contents numbers land on the page where that recipe starts', async () => {
    let model: PdfModel | undefined
    const { bytes, pages } = await buildEdition(all, await data(), {
      ...deps,
      render: async (next) => {
        model = next
        return renderCookbook(next)
      }
    })
    const texts = pdfPageTexts(bytes)

    expect(texts).toHaveLength(pages)
    expect(model?.contents).toHaveLength(13)
    for (const entry of model?.contents ?? []) {
      expect(entry.page).toBeGreaterThan(2)
      expect(texts[entry.page - 1]).toContain(entry.label)
    }
    // Long Lasagna (70 steps) takes several pages, so Meatloaf is not next to it
    const pageOf = (label: string) =>
      model?.contents.find((entry) => entry.label === label)?.page ?? 0
    expect(pageOf('Meatloaf') - pageOf('Long Lasagna')).toBeGreaterThan(2)
    // the owner's order: Bread first, Drink after Dessert, "Other" last
    expect(
      model?.contents
        .filter(({ kind }) => kind === 'group')
        .map(({ label }) => label)
    ).toEqual(['Bread', 'Breakfast', 'Dinner', 'Dessert', 'Drink', 'Other'])
    expect(pageOf('Bread')).toBe(3)
  })

  test('the cover page, recipe text, fractions and one photo', async () => {
    const { bytes } = await buildEdition(all, await data(), deps)
    const texts = pdfPageTexts(bytes)
    const everything = texts.join('\n')

    expect(texts[0]).toContain('The Tanner Juby Cookbook')
    expect(texts[0]).toContain('Recipes from the Juby family')
    expect(texts[0]).toContain('December 31, 2026')
    expect(everything).toContain('From Grandma Juby')
    expect(everything).toContain('Total time 1 h 5 min')
    expect(everything).toContain('Serves 4')
    expect(everything).toContain('Total time 45 min')
    expect(everything).toContain('Ingredients')
    expect(everything).toContain('Topping')
    expect(everything).toContain('Instructions')
    expect(everything).toContain('Step 70: stir well')
    // 1.333 cups reads as "1 1/3", and Helvetica gets no ⅓ or emoji
    expect(everything).toContain('1 1/3 cups flour, sifted')
    expect(everything).toContain('Bake at 350° for 1/3 hour. see')
    expect(everything).toContain('Notes')
    expect(everything).not.toContain('🍪')
    expect(everything).not.toContain('⅓')
    expect(pdfImageCount(bytes)).toBe(1)
  })

  test('no Notion address, signed URL, id, EXIF or GPS is in the bytes', async () => {
    const { bytes } = await buildEdition(all, await data(), deps)
    const raw = Buffer.from(bytes).toString('latin1')

    for (const forbidden of [
      'notion.so',
      'secure.notion-static.com',
      'prod-files-secure',
      'amazonaws',
      'X-Amz',
      'http://',
      'https://',
      'Exif',
      'GPS'
    ]) {
      expect([forbidden, raw.includes(forbidden)]).toEqual([forbidden, false])
    }
  })

  test('the document says who made it, and nothing more', async () => {
    const { bytes } = await buildEdition(all, await data(), deps)
    const raw = Buffer.from(bytes).toString('latin1')

    // the info dictionary points at objects holding "(text)"
    const info = (key: string) => {
      const object = new RegExp(`/${key} (\\d+) 0 R`).exec(raw)?.[1]

      return new RegExp(`\\n${object} 0 obj\\n\\(([^)]*)\\)`).exec(raw)?.[1]
    }

    expect(info('Title')).toBe('The Tanner Juby Cookbook')
    expect(info('Author')).toBe('Tanner Juby')
    expect(info('Creator')).toBe('tannerjuby.me')
  })
})

describe('the size guard on a full-size edition', () => {
  test('about 220 recipes with covers fit in 4 MB', async () => {
    const photos = await Promise.all([1, 2, 3, 4, 5].map(photo))
    const many = Array.from({ length: 220 }, (_, i) =>
      recipe(i, {
        title: `Dish ${String(i).padStart(3, '0')}`,
        types: [['Dinner', 'Dessert', 'Side', 'Soup'][i % 4] ?? 'Dinner'],
        hasCover: i % 4 === 0
      })
    )
    const input: EditionData = {
      recipes: many,
      lines: many.flatMap(({ id }) =>
        Array.from({ length: 10 }, (_, n) => line(id, n + 1))
      ),
      ingredients: [flour],
      bodies: new Map(
        many.map(({ id }) => [id, steps(8, 'until the batter is smooth')])
      ),
      covers: new Map(
        await Promise.all(
          many
            .filter(({ hasCover }) => hasCover)
            .map(async ({ id }, i) => {
              const { data } = await prepareCover(photos[i % 5]!, 600)
              return [id, data] as const
            })
        )
      )
    }
    const started = Date.now()
    const { bytes, pages } = await buildEdition(all, input, deps)

    console.log(
      `220 recipes, ${input.covers.size} covers: ${pages} pages, ${bytes.length} bytes, ${Date.now() - started} ms`
    )
    expect(bytes.length).toBeLessThan(sizeLimit)
    expect(pages).toBeGreaterThan(220)
  }, 180_000)

  test('photos too heavy at 600 px are shrunk, then dropped, to stay under 4 MB', async () => {
    // a different noisy photo per recipe (the renderer stores identical bytes once)
    const noisy = () =>
      sharp(randomBytes(800 * 600 * 3), {
        raw: { width: 800, height: 600, channels: 3 }
      })
        .jpeg({ quality: 95 })
        .toBuffer()
    const heavy = await Promise.all(
      Array.from(
        { length: 120 },
        async () => (await prepareCover(await noisy(), 600)).data
      )
    )
    const many = Array.from({ length: 120 }, (_, i) =>
      recipe(i, { title: `Dish ${String(i).padStart(3, '0')}`, hasCover: true })
    )
    const warnings: string[] = []
    const started = Date.now()
    const { bytes } = await buildEdition(
      all,
      {
        recipes: many,
        lines: [],
        ingredients: [],
        bodies: new Map(),
        covers: new Map(many.map(({ id }, i) => [id, heavy[i]!]))
      },
      { ...deps, warn: (message) => warnings.push(message) }
    )

    console.log(
      `heavy covers: ${heavy[0]!.length} bytes each at 600 px, result ${bytes.length} bytes, ${pdfImageCount(bytes)} images, ${Date.now() - started} ms`
    )
    expect(heavy.reduce((sum, bytes) => sum + bytes.length, 0)).toBeGreaterThan(
      sizeLimit
    )
    expect(bytes.length).toBeLessThan(sizeLimit)
    expect(warnings).toEqual([])
  }, 180_000)
})
