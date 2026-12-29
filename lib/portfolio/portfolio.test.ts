import assert from 'node:assert/strict'
import test from 'node:test'

import {
  filterItems,
  findProject,
  readFilters,
  safeProjectUrl,
  tagCounts,
  writeFilters,
  type PortfolioFilters
} from './portfolio.ts'

const item = (
  slug: string,
  overrides: Partial<{
    title: string
    types: string[]
    tags: string[]
    timeline: string
    project: string
    summary: string
  }> = {}
) => ({
  slug,
  title: slug,
  types: ['My Projects'],
  tags: [],
  timeline: '',
  project: '',
  summary: '',
  ...overrides
})

// Shaped like the real Portfolio Items rows, newest first.
const items = [
  item('atomic-components', {
    title: 'Atomic Components',
    tags: ['React', 'Storybook', 'Typescript'],
    timeline: '2023',
    project: 'Design system'
  }),
  item('asu-analytics-portal', {
    title: 'ASU Analytics Portal',
    tags: ['React', 'API', 'Vite'],
    timeline: '2021 - 2022',
    project: 'Arizona State University',
    summary: 'Dashboards for advisors.'
  }),
  item('burnout', {
    title: 'Burnout',
    types: ['Interesting Reads'],
    tags: ['Architecture'],
    project: 'Essay'
  }),
  item('rails-api', {
    title: 'Rails API',
    tags: ['Ruby on Rails', 'API', 'PostgreSQL']
  })
]

const none: PortfolioFilters = { q: '', types: [], tags: [] }
const slugs = (list: { slug: string }[]) => list.map((entry) => entry.slug)

const known = {
  types: ['My Projects', 'Interesting Reads'],
  tags: ['React', 'Vite', 'API', 'Architecture', 'C++ & Co']
}

test('empty filters return every item in the original order', () => {
  assert.deepEqual(slugs(filterItems(items, none)), slugs(items))
})

test('text search is case-insensitive over title, summary, project, timeline and tags', () => {
  const find = (q: string) => slugs(filterItems(items, { ...none, q }))

  assert.deepEqual(find('ATOMIC'), ['atomic-components'])
  assert.deepEqual(find('advisors'), ['asu-analytics-portal'])
  assert.deepEqual(find('arizona state'), ['asu-analytics-portal'])
  assert.deepEqual(find('2021'), ['asu-analytics-portal'])
  assert.deepEqual(find('postgres'), ['rails-api'])
  assert.deepEqual(find('  essay  '), ['burnout'])
  assert.deepEqual(find('zzzz'), [])
})

test('selected types match any of them', () => {
  const find = (types: string[]) =>
    slugs(filterItems(items, { ...none, types }))

  assert.deepEqual(find(['Interesting Reads']), ['burnout'])
  assert.deepEqual(find(['Interesting Reads', 'My Projects']), slugs(items))
})

test('selected tags must all match, so each tag narrows the list', () => {
  const find = (tags: string[]) => slugs(filterItems(items, { ...none, tags }))

  assert.deepEqual(find(['React']), [
    'atomic-components',
    'asu-analytics-portal'
  ])
  assert.deepEqual(find(['React', 'Vite']), ['asu-analytics-portal'])
  assert.deepEqual(find(['React', 'Architecture']), [])
})

test('text, types and tags combine', () => {
  assert.deepEqual(
    slugs(
      filterItems(items, { q: 'api', types: ['My Projects'], tags: ['React'] })
    ),
    ['asu-analytics-portal']
  )
})

test('tag counts sort by count, then name', () => {
  assert.deepEqual(tagCounts(items), [
    { tag: 'API', count: 2 },
    { tag: 'React', count: 2 },
    { tag: 'Architecture', count: 1 },
    { tag: 'PostgreSQL', count: 1 },
    { tag: 'Ruby on Rails', count: 1 },
    { tag: 'Storybook', count: 1 },
    { tag: 'Typescript', count: 1 },
    { tag: 'Vite', count: 1 }
  ])
  assert.deepEqual(tagCounts([]), [])
})

test('findProject returns the item for a slug, undefined for unknown or unpublished ones', () => {
  assert.equal(findProject(items, 'burnout'), items[2])
  assert.equal(findProject(items, 'not-a-project'), undefined)
  assert.equal(findProject(items, ''), undefined)
  // a row with Published off is never in the list, so its slug is unknown
  assert.equal(findProject(items.slice(0, 2), 'burnout'), undefined)
})

test('readFilters reads q, type and repeated tag', () => {
  const params = new URLSearchParams(
    'q=react&type=My%20Projects&tag=React&tag=Vite'
  )

  assert.deepEqual(readFilters(params, known), {
    q: 'react',
    types: ['My Projects'],
    tags: ['React', 'Vite']
  })
})

test('readFilters returns empty filters when nothing is set', () => {
  assert.deepEqual(readFilters(new URLSearchParams(), known), none)
})

test('readFilters ignores unknown types and tags and drops repeats', () => {
  const params = new URLSearchParams(
    'type=Bogus&type=Interesting%20Reads&type=Interesting%20Reads&tag=Nope&tag=API&tag=API'
  )

  assert.deepEqual(readFilters(params, known), {
    q: '',
    types: ['Interesting Reads'],
    tags: ['API']
  })
})

test('readFilters bounds the query length and the number of values', () => {
  const manyTags = Array.from({ length: 60 }, (_, index) => `t${index}`)
  const params = new URLSearchParams()
  params.set('q', 'x'.repeat(5000))
  for (const tag of manyTags) params.append('tag', tag)

  const result = readFilters(params, { types: [], tags: manyTags })

  assert.equal(result.q.length, 100)
  assert.equal(result.tags.length, 10)
  assert.deepEqual(result.tags, manyTags.slice(0, 10))
})

test('readFilters never throws on malformed percent-encoding', () => {
  const params = new URLSearchParams('q=%E0%A4%A&type=%&tag=%zz&tag=React')

  assert.doesNotThrow(() => readFilters(params, known))
  assert.deepEqual(readFilters(params, known), {
    q: '�%A',
    types: [],
    tags: ['React']
  })
})

test('writeFilters writes only what is set, and round-trips through readFilters', () => {
  assert.equal(writeFilters(none), '')
  assert.equal(
    writeFilters({
      q: 'react',
      types: ['My Projects'],
      tags: ['React', 'C++ & Co']
    }),
    'q=react&type=My+Projects&tag=React&tag=C%2B%2B+%26+Co'
  )

  const filters = {
    q: 'react app',
    types: ['Interesting Reads'],
    tags: ['C++ & Co', 'Vite']
  }
  assert.deepEqual(
    readFilters(new URLSearchParams(writeFilters(filters)), known),
    {
      q: 'react app',
      types: ['Interesting Reads'],
      tags: ['C++ & Co', 'Vite']
    }
  )
})

test('writeFilters leaves out a blank search', () => {
  assert.equal(writeFilters({ ...none, q: '   ' }), '')
})

test('safeProjectUrl allows only https links', () => {
  assert.equal(
    safeProjectUrl('https://example.com/app'),
    'https://example.com/app'
  )
  assert.equal(safeProjectUrl('http://example.com'), undefined)
  assert.equal(safeProjectUrl('javascript:alert(1)'), undefined)
  assert.equal(safeProjectUrl('data:text/html,<p>x</p>'), undefined)
  assert.equal(safeProjectUrl('not a url'), undefined)
  assert.equal(safeProjectUrl(''), undefined)
  assert.equal(safeProjectUrl(undefined), undefined)
})

test('safeProjectUrl rejects links that carry credentials', () => {
  assert.equal(safeProjectUrl('https://user:pass@example.com/app'), undefined)
  assert.equal(safeProjectUrl('https://user@example.com'), undefined)
  assert.equal(safeProjectUrl('https://:pass@example.com'), undefined)
})
