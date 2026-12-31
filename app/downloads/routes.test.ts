// @vitest-environment node
import { createRequire } from 'node:module'
import { beforeEach, describe, expect, test, vi } from 'vitest'

import type { Recipe } from '../../lib/notion/types'
import type { EditionSource } from '../../lib/pdf/load'
import { pdfPageTexts } from '../../test-utils/pdf'

// the project's pattern for sharp in tests (see lib/topo/displace.test.ts)
const sharp = createRequire(import.meta.url)('sharp')

// The Notion reads are the only thing faked; everything after them is real.
const source = vi.hoisted(() => ({ current: undefined as unknown }))

vi.mock('../../lib/pdf/data', () => ({
  get notionSource() {
    return source.current
  }
}))

const recipe = (id: string, over: Partial<Recipe> = {}): Recipe => ({
  id,
  title: `Dish ${id}`,
  slug: id,
  overview: '',
  types: ['Dinner'],
  tags: [],
  yield: '',
  originalAuthor: '',
  hasCover: false,
  featured: false,
  dateAdded: '2026-01-01',
  lastEditedTime: '2026-01-01T00:00:00.000Z',
  ...over
})

async function useRecipes(recipes: Recipe[]) {
  const photo = await sharp({
    create: { width: 800, height: 600, channels: 3, background: '#a33' }
  })
    .jpeg()
    .toBuffer()
  const fake: EditionSource = {
    getRecipes: async () => recipes,
    getRecipeLines: async () => [],
    getIngredients: async () => [],
    getBody: async () => [
      { type: 'paragraph', runs: [{ text: 'Mix and bake.' }] }
    ],
    getCoverBytes: async () => new Uint8Array(photo)
  }

  source.current = fake
}

const recipes = [
  recipe('1', { originalAuthor: 'Grandma Juby', hasCover: true }),
  recipe('2', { originalAuthor: 'Tracie Juby' }),
  recipe('3', { originalAuthor: 'Outsider' }),
  recipe('4')
]

const routes = {
  all: () => import('./juby-cookbook.pdf/route'),
  family: () => import('./juby-family-cookbook.pdf/route'),
  grandma: () => import('./grandma-juby-recipes.pdf/route')
}

beforeEach(async () => {
  await useRecipes(recipes)
})

describe('the three download routes', () => {
  test.each([
    // fixture: 1 Grandma Juby, 2 Tracie Juby, 3 Outsider, 4 no author
    ['all', 'juby-cookbook.pdf', ['Dish 1', 'Dish 2', 'Dish 3', 'Dish 4']],
    ['family', 'juby-family-cookbook.pdf', ['Dish 1', 'Dish 2']],
    ['grandma', 'grandma-juby-recipes.pdf', ['Dish 1']]
  ] as const)(
    '%s: a PDF with the right headers and recipes',
    async (key, file, inside) => {
      const route = await routes[key]()
      const response = await route.GET()
      const bytes = new Uint8Array(await response.arrayBuffer())
      const text = pdfPageTexts(bytes).join('\n')

      expect(response.status).toBe(200)
      expect(response.headers.get('Content-Type')).toBe('application/pdf')
      expect(response.headers.get('Content-Disposition')).toBe(
        `inline; filename="${file}"`
      )
      expect(response.headers.get('Cache-Control')).toBe(
        'public, max-age=3600, s-maxage=3600, stale-while-revalidate=3600'
      )
      expect(Buffer.from(bytes).subarray(0, 5).toString()).toBe('%PDF-')
      // exactly these recipes are in the book: the others' titles are absent
      const outside = ['Dish 1', 'Dish 2', 'Dish 3', 'Dish 4'].filter(
        (title) => !inside.includes(title)
      )

      for (const title of inside) {
        expect(text).toContain(title)
      }
      for (const title of outside) {
        expect(text).not.toContain(title)
      }
    }
  )

  test('grandma holds only her recipe, family not the outsider', async () => {
    const grandma = pdfPageTexts(
      new Uint8Array(await (await (await routes.grandma()).GET()).arrayBuffer())
    ).join('\n')
    const family = pdfPageTexts(
      new Uint8Array(await (await (await routes.family()).GET()).arrayBuffer())
    ).join('\n')

    expect(grandma).toContain('Dish 1')
    expect(grandma).not.toContain('Dish 2')
    expect(family).toContain('Dish 2')
    expect(family).not.toContain('Dish 3')
    expect(family).not.toContain('Dish 4')
  })

  test('an edition with no recipe is a 404, not an empty PDF', async () => {
    await useRecipes([recipe('3', { originalAuthor: 'Outsider' })])

    expect((await (await routes.grandma()).GET()).status).toBe(404)
    expect((await (await routes.family()).GET()).status).toBe(404)
    expect((await (await routes.all()).GET()).status).toBe(200)
  })

  test('the bytes hold no Notion address, signed URL, EXIF or GPS', async () => {
    const response = await (await routes.all()).GET()
    const raw = Buffer.from(await response.arrayBuffer()).toString('latin1')

    for (const forbidden of [
      'notion.so',
      'secure.notion-static.com',
      'prod-files-secure',
      'X-Amz',
      'Exif',
      'GPS'
    ]) {
      expect([forbidden, raw.includes(forbidden)]).toEqual([forbidden, false])
    }
  })

  test('every route is static, hourly, and asks for at most 60 seconds (the Vercel Hobby limit)', async () => {
    for (const load of Object.values(routes)) {
      const route = await load()

      expect(route.dynamic).toBe('force-static')
      expect(route.revalidate).toBe(3600)
      expect(route.maxDuration).toBeGreaterThanOrEqual(1)
      expect(route.maxDuration).toBeLessThanOrEqual(60)
    }
  })
})
