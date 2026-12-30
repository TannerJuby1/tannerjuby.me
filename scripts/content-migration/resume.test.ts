import assert from 'node:assert/strict'
import test from 'node:test'

import { monthYearToDate, parseResume, splitTopLevel } from './resume.ts'

const page = (content: string) =>
  `<page>\n<content>\n${content}\n</content>\n</page>`

const sample = page(`<bookmark source="https://drive.example/file" />

# Tanner Juby

<b>Senior Software Engineer · Denver, CO</b><br />(307) 680-4269 · [me@example.com](mailto:me@example.com) · [site](https://example.com)

---

## Profile

Twelve years of experience.
Second line.

---

## Skills

- <b>Architecture:</b> System Design, API Design (REST, OpenAPI), Feature Flagging
- <b>Languages:</b> TypeScript, Ruby

## Experience

### Senior Software Engineer

<b>Dark Corner Solutions</b> \\| Denver, CO \\| August 2023 – November 2026 \\| <mention url="https://x">Portfolio</mention>

- Built a thing with [a link](https://example.com).
- Led a team.

### Senior Software Engineer / Engineering Manager

<b>DEPT</b> \\| Denver, CO \\| March 2018 – August 2023 <i>(Manager: March 2022 – August 2023)</i> \\| <mention url="https://x">Portfolio</mention>

- Managed four engineers.

### Software Engineer

<b>ZenBanana</b> \\| Denver, CO \\| September 2014 – March 2018

- Adopted Swift.

## Education

<b>Bachelor of Science – Computer Science</b><br />University of Colorado Denver \\| May 2017
`)

test('header: title, phone, email, summary and the PDF link', () => {
  const resume = parseResume(sample)

  assert.equal(resume.title, 'Senior Software Engineer · Denver, CO')
  assert.equal(resume.phone, '(307) 680-4269')
  assert.equal(resume.email, 'me@example.com')
  assert.equal(resume.summary, 'Twelve years of experience. Second line.')
  assert.equal(resume.resumePdf, 'https://drive.example/file')
})

test('skills keep commas that sit inside parentheses', () => {
  const { skills } = parseResume(sample)

  assert.deepEqual(skills[0], {
    group: 'Architecture',
    items: ['System Design', 'API Design (REST, OpenAPI)', 'Feature Flagging'],
    order: 1
  })
  assert.deepEqual(skills[1]!.items, ['TypeScript', 'Ruby'])
})

test('jobs: dates, role note, portfolio flag, bullets', () => {
  const work = parseResume(sample).entries.filter(
    (entry) => entry.kind === 'Work'
  )

  assert.equal(work.length, 3)
  assert.deepEqual(
    [
      work[0]!.role,
      work[0]!.company,
      work[0]!.location,
      work[0]!.start,
      work[0]!.end,
      work[0]!.linkToPortfolio
    ],
    [
      'Senior Software Engineer',
      'Dark Corner Solutions',
      'Denver, CO',
      '2023-08-01',
      '2026-11-01',
      true
    ]
  )
  assert.equal(
    work[0]!.bodyMarkdown,
    '- Built a thing with [a link](https://example.com).\n- Led a team.'
  )
  assert.equal(work[1]!.roleNote, 'Manager: March 2022 – August 2023')
  assert.equal(work[1]!.start, '2018-03-01')
  assert.equal(work[2]!.linkToPortfolio, false)
  assert.deepEqual(
    work.map((entry) => entry.order),
    [1, 2, 3]
  )
})

test('education has a degree, a school and an end date', () => {
  const education = parseResume(sample).entries.find(
    (entry) => entry.kind === 'Education'
  )

  assert.equal(education?.role, 'Bachelor of Science – Computer Science')
  assert.equal(education?.company, 'University of Colorado Denver')
  assert.equal(education?.end, '2017-05-01')
  assert.equal(education?.start, undefined)
})

test('helpers', () => {
  assert.equal(monthYearToDate('September 2014'), '2014-09-01')
  assert.equal(monthYearToDate('nonsense'), undefined)
  assert.deepEqual(splitTopLevel('A (b, c), D'), ['A (b, c)', 'D'])
})
