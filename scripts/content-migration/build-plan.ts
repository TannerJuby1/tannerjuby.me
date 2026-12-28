// Usage: node --experimental-strip-types scripts/content-migration/build-plan.ts <dir>
// Reads <dir>/raw-recipes.json and <dir>/created.json (see docs/plans/site-redesign.md)
// and writes <dir>/plan-recipes.json for the Notion writer to apply.
import { readFileSync, writeFileSync } from 'node:fs'

import { parseRecipePage } from './recipe.ts'

const dir = process.argv[2]
if (!dir) throw new Error('Pass the data directory')

const raw = JSON.parse(
  readFileSync(`${dir}/raw-recipes.json`, 'utf8')
) as Array<{
  id: string
  text: string
}>
const created = JSON.parse(
  readFileSync(`${dir}/created.json`, 'utf8')
) as Record<string, string | null>

const recipes = raw.map(({ id, text }) => {
  const recipe = parseRecipePage(text)
  return {
    ...recipe,
    legacyId: id,
    dateAdded: created[id]?.slice(0, 10) ?? null
  }
})

writeFileSync(`${dir}/plan-recipes.json`, JSON.stringify(recipes))
console.log(
  `${recipes.length} recipes, ${recipes.reduce((n, r) => n + r.ingredients.length, 0)} ingredient rows, ` +
    `${recipes.filter((r) => !r.dateAdded).length} without a date`
)
