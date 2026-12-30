import { afterEach, describe, expect, it, vi } from 'vitest'

import { GET } from './route'

describe('GET /robots.txt', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('in production allows the site, blocks /api/ and names the sitemap', async () => {
    vi.stubEnv('VERCEL_ENV', 'production')

    const body = await GET().text()

    expect(body).toContain('Allow: /\n')
    expect(body).toContain('Disallow: /api/\n')
    expect(body).toContain('Sitemap: https://tannerjuby.me/sitemap.xml')
    expect(body).not.toContain('get-tweet-ast')
    expect(body).not.toContain('search-notion')
  })

  it('anywhere else blocks everything so previews are not indexed', async () => {
    vi.stubEnv('VERCEL_ENV', 'preview')

    const body = await GET().text()

    expect(body).toContain('Disallow: /\n')
    expect(body).not.toContain('Allow:')
  })

  it('is not marked immutable, since the body depends on the environment', () => {
    expect(GET().headers.get('Cache-Control')).not.toContain('immutable')
  })
})
