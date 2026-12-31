import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import test from 'node:test'

import type { Recipe } from '../notion/types.ts'
import { editions } from './editions.ts'
import { loadEditionData, type EditionSource } from './load.ts'

// the project's pattern for sharp in tests (see lib/topo/displace.test.ts)
const sharp = createRequire(import.meta.url)('sharp')

const recipe = (id: string, over: Partial<Recipe> = {}): Recipe => ({
  id,
  title: id,
  slug: id,
  overview: '',
  types: [],
  tags: [],
  yield: '',
  originalAuthor: 'Grandma Juby',
  hasCover: false,
  featured: false,
  dateAdded: '2026-01-01',
  lastEditedTime: '2026-01-01T00:00:00.000Z',
  ...over
})

const edition = (key: string) => {
  const found = editions.find((candidate) => candidate.key === key)
  assert.ok(found)
  return found
}

const photo = () =>
  sharp({
    create: { width: 900, height: 600, channels: 3, background: '#a33' }
  })
    .jpeg()
    .toBuffer()

function source(recipes: Recipe[], over: Partial<EditionSource> = {}) {
  const reads = { bodies: [] as string[], covers: [] as string[] }
  let running = 0
  let peak = 0
  const slow = async <T>(value: T): Promise<T> => {
    running += 1
    peak = Math.max(peak, running)
    await new Promise((resolve) => setTimeout(resolve, 5))
    running -= 1
    return value
  }
  const full: EditionSource = {
    getRecipes: async () => recipes,
    getRecipeLines: async () => [],
    getIngredients: async () => [],
    getBody: async (id) => {
      reads.bodies.push(id)
      return slow([])
    },
    getCoverBytes: async (id) => {
      reads.covers.push(id)
      return slow(new Uint8Array(await photo()))
    },
    ...over
  }

  return { full, reads, peak: () => peak }
}

test('reads bodies only for the edition recipes, and covers only where one exists', async () => {
  const { full, reads } = source([
    recipe('a', { hasCover: true }),
    recipe('b'),
    recipe('outsider', { originalAuthor: 'Someone Else', hasCover: true })
  ])
  const data = await loadEditionData(edition('grandma'), full)

  assert.deepEqual(
    data?.recipes.map(({ id }) => id),
    ['a', 'b']
  )
  assert.deepEqual(reads.bodies.toSorted(), ['a', 'b'])
  assert.deepEqual(reads.covers, ['a'])
  assert.deepEqual([...(data?.covers.keys() ?? [])], ['a'])
  assert.deepEqual([...(data?.bodies.keys() ?? [])].toSorted(), ['a', 'b'])
})

test('an edition with no recipe is undefined and reads nothing more', async () => {
  const { full, reads } = source([recipe('x', { originalAuthor: 'Outsider' })])

  assert.equal(await loadEditionData(edition('grandma'), full), undefined)
  assert.deepEqual(reads.bodies, [])
})

test('never more than four reads at once', async () => {
  const many = Array.from({ length: 30 }, (_, i) =>
    recipe(`r${i}`, { hasCover: true })
  )
  const { full, peak } = source(many)
  const data = await loadEditionData(edition('all'), full)

  assert.equal(data?.recipes.length, 30)
  assert.equal(data?.covers.size, 30)
  assert.ok(peak() >= 2, 'it does read in parallel')
  assert.ok(peak() <= 4, `peak was ${peak()}`)
})

test('a cover that fails to load leaves out only the photo', async () => {
  const { full } = source(
    [recipe('a', { hasCover: true }), recipe('b', { hasCover: true })],
    {
      getCoverBytes: async (id) => {
        if (id === 'a') {
          throw new Error(
            'https://prod-files-secure.s3.us-west-2.amazonaws.com/x?X-Amz-Signature=s'
          )
        }
        return new Uint8Array(await photo())
      }
    }
  )
  const data = await loadEditionData(edition('all'), full)

  assert.deepEqual([...(data?.covers.keys() ?? [])], ['b'])
  assert.equal(data?.recipes.length, 2)
})
