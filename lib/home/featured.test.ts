import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { selectFeatured } from './featured.ts'

const item = (id: string, featured: boolean, dateAdded: string) => ({
  id,
  featured,
  dateAdded
})

describe('selectFeatured', () => {
  it('keeps only featured items', () => {
    const result = selectFeatured(
      [item('a', true, '2026-01-01'), item('b', false, '2026-02-01')],
      6
    )

    assert.deepEqual(
      result.map((entry) => entry.id),
      ['a']
    )
  })

  it('lists the newest first', () => {
    const result = selectFeatured(
      [
        item('old', true, '2025-03-01'),
        item('new', true, '2026-06-01'),
        item('mid', true, '2026-01-15')
      ],
      6
    )

    assert.deepEqual(
      result.map((entry) => entry.id),
      ['new', 'mid', 'old']
    )
  })

  it('stops at the limit, keeping the newest', () => {
    const result = selectFeatured(
      [
        item('a', true, '2026-01-01'),
        item('b', true, '2026-03-01'),
        item('c', true, '2026-02-01')
      ],
      2
    )

    assert.deepEqual(
      result.map((entry) => entry.id),
      ['b', 'c']
    )
  })

  it('returns an empty list when nothing is featured and does not change its input', () => {
    const input = [item('a', false, '2026-01-01')]

    assert.deepEqual(selectFeatured(input, 3), [])
    assert.equal(input.length, 1)
  })
})
