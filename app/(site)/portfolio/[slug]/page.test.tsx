import { beforeEach, describe, expect, it, vi } from 'vitest'

// Mocks are the external boundaries only: the Notion-backed reads, and the
// framework's notFound (which throws, as the real one does).
const items = vi.hoisted(() => [
  {
    id: 'a',
    slug: 'atomic-components',
    title: 'Atomic Components',
    summary: 'A library.',
    hasCover: false
  },
  { id: 'b', slug: 'burnout', title: 'Burnout', summary: '', hasCover: true }
])

vi.mock('../../../../lib/notion/data', () => ({
  getPortfolioItems: vi.fn<() => Promise<typeof items>>(async () => items),
  getPortfolioBody: vi.fn<() => Promise<never[]>>(async () => [])
}))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_HTTP_ERROR_FALLBACK;404')
  }
}))

import ProjectPage, { generateMetadata, generateStaticParams } from './page'

const params = (slug: string) => ({ params: Promise.resolve({ slug }) })

describe('project page', () => {
  beforeEach(() => vi.clearAllMocks())

  it('builds one static param per project', async () => {
    expect(await generateStaticParams()).toEqual([
      { slug: 'atomic-components' },
      { slug: 'burnout' }
    ])
  })

  it('gives the title, summary and canonical path as metadata, with the site image when there is no cover', async () => {
    const metadata = await generateMetadata(params('atomic-components'))

    expect(metadata.title).toBe('Atomic Components')
    expect(metadata.description).toBe('A library.')
    expect(metadata.alternates).toEqual({
      canonical: '/portfolio/atomic-components'
    })
    expect(metadata.openGraph).toMatchObject({
      url: '/portfolio/atomic-components'
    })
    expect(metadata.openGraph).toMatchObject({
      images: ['/opengraph-image']
    })
  })

  it('uses the signed cover path as the social image when there is a cover', async () => {
    vi.stubEnv('NOTION_TOKEN', 'test-token')
    const metadata = await generateMetadata(params('burnout'))

    expect(metadata.description).toBeUndefined()
    expect(metadata.openGraph).toMatchObject({
      images: [expect.stringMatching(/^\/media\/page\/b\/[0-9a-f]{64}$/)]
    })
    vi.unstubAllEnvs()
  })

  // The status stays 200 (a soft 404, see the step 9 log); the page itself
  // calls notFound() to show the 404 UI, so metadata only has to be sensible.
  it('gives a plain title for an unknown slug instead of throwing', async () => {
    expect(await generateMetadata(params('not-a-project'))).toEqual({
      title: 'Not found'
    })
  })

  it('shows the not-found UI for an unknown slug', async () => {
    await expect(ProjectPage(params('not-a-project'))).rejects.toThrow(
      'NEXT_HTTP_ERROR_FALLBACK;404'
    )
  })
})
