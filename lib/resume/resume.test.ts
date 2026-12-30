import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import test from 'node:test'

import type { ResumeEntry } from '../notion/types.ts'
import { entryMeta, formatPeriod, splitEntries } from './resume.ts'

const entry = (overrides: Partial<ResumeEntry>): ResumeEntry => ({
  id: 'x',
  kind: 'Work',
  role: 'Engineer',
  company: 'Acme',
  location: '',
  roleNote: '',
  linkToPortfolio: false,
  order: 0,
  ...overrides
})

test('formatPeriod writes full month names and an en dash', () => {
  assert.equal(
    formatPeriod('2023-08-01', '2026-11-01'),
    'August 2023 – November 2026'
  )
  assert.equal(
    formatPeriod('2018-03-01', '2023-08-31'),
    'March 2018 – August 2023'
  )
})

test('formatPeriod says Present without an end and shows only the end alone', () => {
  assert.equal(formatPeriod('2023-08-01', undefined), 'August 2023 – Present')
  assert.equal(formatPeriod(undefined, '2017-05-01'), 'May 2017')
  assert.equal(formatPeriod(undefined, undefined), '')
})

test('formatPeriod ignores a time part and bad input', () => {
  assert.equal(
    formatPeriod('2023-08-01T00:00:00.000Z', '2026-11-30'),
    'August 2023 – November 2026'
  )
  assert.equal(formatPeriod('garbage', undefined), '')
})

test('formatPeriod gives the same months under different time zones', () => {
  const script =
    "import('./lib/resume/resume.ts').then(m => console.log(m.formatPeriod('2023-08-01', '2026-11-01')))"

  for (const tz of [
    'UTC',
    'America/Denver',
    'Pacific/Kiritimati',
    'Pacific/Pago_Pago'
  ]) {
    const out = execFileSync(
      process.execPath,
      ['--experimental-strip-types', '--no-warnings', '-e', script],
      { env: { ...process.env, TZ: tz }, encoding: 'utf8' }
    ).trim()

    assert.equal(out, 'August 2023 – November 2026', tz)
  }
})

test('entryMeta joins company, location and period with pipes', () => {
  assert.equal(
    entryMeta(
      entry({
        company: 'Dark Corner Solutions',
        location: 'Denver, CO',
        start: '2023-08-01',
        end: '2026-11-01'
      })
    ),
    'Dark Corner Solutions | Denver, CO | August 2023 – November 2026'
  )
})

test('entryMeta leaves out empty parts', () => {
  assert.equal(
    entryMeta(
      entry({ company: 'ZenBanana', start: '2014-09-01', end: '2018-03-01' })
    ),
    'ZenBanana | September 2014 – March 2018'
  )
  assert.equal(entryMeta(entry({ company: '', location: '' })), '')
})

test('entryMeta gives the education line with only the end date', () => {
  assert.equal(
    entryMeta(
      entry({
        kind: 'Education',
        company: 'University of Colorado Denver',
        end: '2017-05-01'
      })
    ),
    'University of Colorado Denver | May 2017'
  )
})

test('entryMeta appends the role note in parentheses', () => {
  assert.equal(
    entryMeta(
      entry({
        company: 'DEPT',
        location: 'Denver, CO',
        start: '2018-03-01',
        end: '2023-08-01',
        roleNote: 'Manager: March 2022 – August 2023'
      })
    ),
    'DEPT | Denver, CO | March 2018 – August 2023 (Manager: March 2022 – August 2023)'
  )
})

test('splitEntries puts work newest first by order and education apart', () => {
  const result = splitEntries([
    entry({ id: 'zen', order: 3 }),
    entry({ id: 'edu', kind: 'Education', order: 4 }),
    entry({ id: 'dark', order: 1 }),
    entry({ id: 'dept', order: 2 })
  ])

  assert.deepEqual(
    result.work.map((e) => e.id),
    ['dark', 'dept', 'zen']
  )
  assert.deepEqual(
    result.education.map((e) => e.id),
    ['edu']
  )
})
