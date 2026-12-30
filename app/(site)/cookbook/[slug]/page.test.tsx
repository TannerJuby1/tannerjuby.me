import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Mocks are the external boundaries only: the Notion-backed reads, and the
// framework's notFound (which throws, as the real one does).
const recipes = vi.hoisted(() => [
  {
    id: 'a1',
    slug: 'pie-crust',
    title: 'Pie Crust',
    overview: 'Flaky.',
    hasCover: true
  },
  { id: 'b2', slug: 'toast', title: 'Toast', overview: '', hasCover: false }
])

vi.mock('../../../../lib/notion/data', () => ({
  getRecipes: vi.fn<() => Promise<typeof recipes>>(async () => recipes)
}))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_HTTP_ERROR_FALLBACK;404')
  }
}))

import { generateMetadata } from './page'

const params = (slug: string) => ({ params: Promise.resolve({ slug }) })

describe('recipe page metadata', () => {
  beforeEach(() => vi.stubEnv('NOTION_TOKEN', 'test-token'))
  afterEach(() => vi.unstubAllEnvs())

  it('with a cover: canonical path, Open Graph and Twitter use the signed cover path', async () => {
    const metadata = await generateMetadata(params('pie-crust'))
    const cover = [expect.stringMatching(/^\/media\/page\/a1\/[0-9a-f]{64}$/)]

    expect(metadata.title).toBe('Pie Crust')
    expect(metadata.description).toBe('Flaky.')
    expect(metadata.alternates).toEqual({ canonical: '/cookbook/pie-crust' })
    expect(metadata.openGraph).toMatchObject({
      url: '/cookbook/pie-crust',
      title: 'Pie Crust',
      images: cover
    })
    expect(metadata.twitter).toMatchObject({
      card: 'summary_large_image',
      images: cover
    })
  })

  it('without a cover: the generated site image is used', async () => {
    const metadata = await generateMetadata(params('toast'))

    expect(metadata.description).toBeUndefined()
    expect(metadata.openGraph).toMatchObject({ images: ['/opengraph-image'] })
    expect(metadata.twitter).toMatchObject({ images: ['/opengraph-image'] })
  })

  it('gives a plain title for an unknown slug', async () => {
    expect(await generateMetadata(params('nope'))).toEqual({
      title: 'Not found'
    })
  })
})
