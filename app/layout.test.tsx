import { describe, expect, it } from 'vitest'

import { metadata } from './layout'

describe('root layout metadata', () => {
  it('gives the home page, which inherits it, the generated site image on both cards', () => {
    expect(metadata.openGraph).toMatchObject({ images: ['/opengraph-image'] })
    expect(metadata.twitter).toMatchObject({
      card: 'summary_large_image',
      images: ['/opengraph-image']
    })
  })
})
