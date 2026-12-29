import assert from 'node:assert/strict'
import test from 'node:test'

import { pickKnown, readQuery, tagCounts } from './url-filters.ts'

test('tagCounts lists the most used first, then by name', () => {
  assert.deepEqual(
    tagCounts([
      { tags: ['b', 'a'] },
      { tags: ['c', 'b'] },
      { tags: ['b'] },
      { tags: [] }
    ]),
    [
      { tag: 'b', count: 3 },
      { tag: 'a', count: 1 },
      { tag: 'c', count: 1 }
    ]
  )
  assert.deepEqual(tagCounts([]), [])
})

test('pickKnown keeps known values once, in order, up to the limit', () => {
  assert.deepEqual(pickKnown(['x', 'b', 'a', 'b', 'c'], ['a', 'b', 'c'], 2), [
    'b',
    'a'
  ])
  assert.deepEqual(pickKnown([], ['a'], 3), [])
  assert.deepEqual(pickKnown(['a'], [], 3), [])
})

test('readQuery returns q cut to the limit, or empty when absent', () => {
  const params = (search: string) => new URLSearchParams(search)

  assert.equal(readQuery(params('q=hello'), 100), 'hello')
  assert.equal(readQuery(params('q=abcdef'), 3), 'abc')
  assert.equal(readQuery(params(''), 100), '')
})
