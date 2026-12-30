import assert from 'node:assert/strict'
import test from 'node:test'

import type { Block } from './blocks.ts'
import {
  collectHeadings,
  headingIds,
  maxIdLength,
  minHeadingsForToc,
  slugifyHeading
} from './headings.ts'

const heading = (level: 1 | 2 | 3 | 4, text: string): Block => ({
  type: 'heading',
  level,
  runs: text ? [{ text }] : []
})
const paragraph = (text: string): Block => ({
  type: 'paragraph',
  runs: [{ text }]
})

test('a table of contents needs at least 3 headings', () => {
  assert.equal(minHeadingsForToc, 3)
})

test('slugs are lower case, URL-safe and without accents', () => {
  assert.equal(slugifyHeading('The Problem'), 'the-problem')
  assert.equal(
    slugifyHeading('  Business   Needs: what & why? '),
    'business-needs-what-why'
  )
  assert.equal(slugifyHeading('Café Crème'), 'cafe-creme')
  assert.equal(slugifyHeading('2021 / 2022 results'), '2021-2022-results')
  assert.equal(
    slugifyHeading('"><script>alert(1)</script>'),
    'script-alert-1-script'
  )
  assert.equal(slugifyHeading('???'), '')
  assert.equal(slugifyHeading(''), '')
})

test('headings come out in page order with their level and text', () => {
  const blocks = [
    heading(1, 'Project Overview'),
    paragraph('Words.'),
    heading(2, 'At a Glance'),
    heading(3, 'Impact')
  ]

  assert.deepEqual(collectHeadings(blocks), [
    { id: 'project-overview', level: 1, text: 'Project Overview' },
    { id: 'at-a-glance', level: 2, text: 'At a Glance' },
    { id: 'impact', level: 3, text: 'Impact' }
  ])
})

test('repeated headings get -2, -3 and a heading can never collide with an earlier id', () => {
  const blocks = [
    heading(1, 'Overview'),
    heading(2, 'Overview'),
    heading(2, 'overview-2'),
    heading(3, 'Overview!')
  ]

  assert.deepEqual(
    collectHeadings(blocks).map((h) => h.id),
    ['overview', 'overview-2', 'overview-2-2', 'overview-3']
  )
})

test('empty headings are skipped, and a heading with no letters still gets an id', () => {
  const blocks = [
    heading(1, ''),
    heading(1, '   '),
    heading(2, '???'),
    heading(2, 'Real')
  ]

  assert.deepEqual(collectHeadings(blocks), [
    { id: 'section', level: 2, text: '???' },
    { id: 'real', level: 2, text: 'Real' }
  ])
})

test('the page skip target id is never taken by a heading', () => {
  assert.deepEqual(
    collectHeadings([heading(1, 'Main')]).map((h) => h.id),
    ['main-2']
  )
})

test('headings inside columns and list items are found too, in reading order', () => {
  const inner = heading(2, 'Inside a column')
  const nested = heading(3, 'Inside a list')
  const blocks: Block[] = [
    heading(1, 'First'),
    {
      type: 'columns',
      columns: [
        { ratio: 0.5, blocks: [inner] },
        { ratio: 0.5, blocks: [paragraph('x')] }
      ]
    },
    {
      type: 'list',
      ordered: false,
      items: [{ runs: [{ text: 'item' }], children: [nested] }]
    },
    heading(1, 'Last')
  ]

  assert.deepEqual(
    collectHeadings(blocks).map((h) => h.id),
    ['first', 'inside-a-column', 'inside-a-list', 'last']
  )
})

test('headingIds maps each rendered heading block to its id, and skips empty ones', () => {
  const a = heading(1, 'A')
  const empty = heading(1, '')
  const b = heading(1, 'A')
  const ids = headingIds([a, empty, b])

  assert.equal(ids.get(a), 'a')
  assert.equal(ids.get(b), 'a-2')
  assert.equal(ids.has(empty), false)
})

test('a long heading gives an id of at most 64 characters, cut at a word boundary when there is one', () => {
  assert.equal(maxIdLength, 64)

  // "abcdefghi " x 20 is 200 characters; 6 whole words (59 characters) fit
  const long = slugifyHeading('abcdefghi '.repeat(20))

  assert.equal(long, `${'abcdefghi-'.repeat(5)}abcdefghi`)
  assert.equal(long.length, 59)
  // no hyphen to cut at: cut at the limit
  assert.equal(slugifyHeading('a'.repeat(200)), 'a'.repeat(64))
  // a cut never leaves a trailing hyphen or an empty id
  assert.equal(slugifyHeading(`${'b'.repeat(63)} c`), 'b'.repeat(63))
  assert.equal(slugifyHeading(`${'b'.repeat(70)} c`), 'b'.repeat(64))
})

test('long headings that share their first 64 characters still get distinct ids of at most 64 characters', () => {
  const prefix = 'x'.repeat(100)
  const ids = collectHeadings([
    heading(1, `${prefix} one`),
    heading(1, `${prefix} two`),
    heading(1, `${prefix} three`)
  ]).map((h) => h.id)

  assert.deepEqual(ids, [
    'x'.repeat(64),
    `${'x'.repeat(62)}-2`,
    `${'x'.repeat(62)}-3`
  ])
  assert.ok(ids.every((id) => id.length <= 64 && /^[a-z0-9-]+$/.test(id)))
})
