import assert from 'node:assert/strict'
import test from 'node:test'

import { buildPageMetadata } from './metadata.ts'

test('sets the canonical path, Open Graph url, type, title and description', () => {
  const metadata = buildPageMetadata({
    title: 'Pie Crust',
    description: 'Flaky.',
    path: '/cookbook/pie-crust'
  })

  assert.deepEqual(metadata.alternates, { canonical: '/cookbook/pie-crust' })
  assert.equal(metadata.title, 'Pie Crust')
  assert.equal(metadata.description, 'Flaky.')
  assert.equal(metadata.openGraph?.url, '/cookbook/pie-crust')
  assert.equal(metadata.openGraph?.title, 'Pie Crust')
  assert.equal(metadata.openGraph?.description, 'Flaky.')
  assert.equal((metadata.openGraph as { type: string }).type, 'website')
})

test('uses the large summary card, with the same title and description', () => {
  const metadata = buildPageMetadata({
    title: 'Resume',
    description: 'Work.',
    path: '/resume'
  })

  assert.deepEqual(metadata.twitter, {
    card: 'summary_large_image',
    title: 'Resume',
    description: 'Work.',
    images: ['/opengraph-image']
  })
})

test('a cover becomes the Open Graph and Twitter image, not the site image', () => {
  const metadata = buildPageMetadata({
    title: 'Pie',
    path: '/cookbook/pie',
    image: '/media/page/abc/sig'
  })

  assert.deepEqual(metadata.openGraph?.images, ['/media/page/abc/sig'])
  assert.deepEqual(metadata.twitter?.images, ['/media/page/abc/sig'])
})

test('with no cover, both cards fall back to the generated site image', () => {
  const metadata = buildPageMetadata({ title: 'Pie', path: '/cookbook/pie' })

  assert.deepEqual(metadata.openGraph?.images, ['/opengraph-image'])
  assert.deepEqual(metadata.twitter?.images, ['/opengraph-image'])
})

test('an empty description is left out rather than sent blank', () => {
  const metadata = buildPageMetadata({
    title: 'Pie',
    path: '/x',
    description: ''
  })

  assert.equal(metadata.description, undefined)
})
