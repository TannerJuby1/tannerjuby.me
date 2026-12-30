import assert from 'node:assert/strict'
import test from 'node:test'

import { signWebhookPayload } from '@notionhq/client'

import { tagsForEvent, verifySignature } from './webhook.ts'

// Clearly fake ids and token.
const sources = {
  cookbook: 'ds-cookbook',
  portfolio: 'ds-portfolio',
  siteSettings: 'ds-site',
  ingredients: 'ds-ingredients',
  recipeIngredients: 'ds-lines',
  resumeEntries: 'ds-resume',
  skillGroups: 'ds-skills'
}
const token = 'secret_test_token_not_real'

const pageEvent = (dataSourceId: string, type = 'page.properties_updated') => ({
  type,
  entity: { id: 'page-1', type: 'page' },
  data: {
    parent: { id: 'db-1', type: 'database', data_source_id: dataSourceId }
  }
})

test('each data source expires only its own tag', () => {
  const expected: Array<[string, string]> = [
    ['ds-cookbook', 'notion-recipes'],
    ['ds-ingredients', 'notion-recipes'],
    ['ds-lines', 'notion-recipes'],
    ['ds-portfolio', 'notion-portfolio'],
    ['ds-resume', 'notion-resume'],
    ['ds-skills', 'notion-resume'],
    ['ds-site', 'notion-site']
  ]

  for (const [id, tag] of expected) {
    assert.deepEqual(tagsForEvent(pageEvent(id), sources), [tag], id)
  }
})

test('data_source events use the entity id', () => {
  const event = {
    type: 'data_source.schema_updated',
    entity: { id: 'ds-portfolio', type: 'data_source' }
  }

  assert.deepEqual(tagsForEvent(event, sources), ['notion-portfolio'])
})

test('unknown parent, no data source, or junk expires everything', () => {
  assert.deepEqual(tagsForEvent(pageEvent('ds-other'), sources), ['notion'])
  assert.deepEqual(
    tagsForEvent(
      { type: 'page.deleted', entity: { id: 'p', type: 'page' } },
      sources
    ),
    ['notion']
  )
  assert.deepEqual(
    tagsForEvent(pageEvent('ds-cookbook', 'page.moved'), sources),
    ['notion']
  )
  assert.deepEqual(tagsForEvent(null, sources), ['notion'])
  assert.deepEqual(tagsForEvent('text', sources), ['notion'])
  assert.deepEqual(tagsForEvent({ entity: 5, data: 7 }, sources), ['notion'])
})

test('a signature made with signWebhookPayload verifies', async () => {
  const body = JSON.stringify(pageEvent('ds-cookbook'))
  const header = await signWebhookPayload({ body, verificationToken: token })

  assert.match(header, /^sha256=[0-9a-f]{64}$/)
  assert.equal(await verifySignature(body, header, token), true)
})

test('a changed body, wrong token, missing or malformed header is rejected', async () => {
  const body = '{"a":1}'
  const header = await signWebhookPayload({ body, verificationToken: token })

  assert.equal(await verifySignature('{"a":2}', header, token), false)
  assert.equal(await verifySignature(body, header, 'other-token'), false)
  assert.equal(await verifySignature(body, null, token), false)
  assert.equal(await verifySignature(body, '', token), false)
  assert.equal(await verifySignature(body, 'sha256=zz', token), false)
  assert.equal(await verifySignature(body, 'nonsense', token), false)
})
