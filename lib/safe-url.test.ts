import assert from 'node:assert/strict'
import test from 'node:test'

import { safeHttpsUrl } from './safe-url.ts'

test('safeHttpsUrl allows only https links', () => {
  assert.equal(
    safeHttpsUrl('https://example.com/app'),
    'https://example.com/app'
  )
  assert.equal(safeHttpsUrl('http://example.com'), undefined)
  assert.equal(safeHttpsUrl('javascript:alert(1)'), undefined)
  assert.equal(safeHttpsUrl('data:text/html,<p>x</p>'), undefined)
  assert.equal(safeHttpsUrl('not a url'), undefined)
  assert.equal(safeHttpsUrl(''), undefined)
  assert.equal(safeHttpsUrl(undefined), undefined)
})

test('safeHttpsUrl rejects links that carry credentials', () => {
  assert.equal(safeHttpsUrl('https://user:pass@example.com/app'), undefined)
  assert.equal(safeHttpsUrl('https://user@example.com'), undefined)
  assert.equal(safeHttpsUrl('https://:pass@example.com'), undefined)
})
