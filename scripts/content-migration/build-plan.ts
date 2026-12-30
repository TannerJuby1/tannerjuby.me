// Usage: node --experimental-strip-types scripts/content-migration/build-plan.ts <dir>
// Reads <dir>/raw-recipes.json and <dir>/created.json (see docs/plans/site-redesign.md)
// and writes <dir>/plan-recipes.json for the Notion writer to apply.
import { readFileSync, writeFileSync } from 'node:fs'

import { buildCatalog, canonicalize, displayName } from './catalog.ts'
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

// Link every line to a catalog ingredient. Words stripped from the name
// ("melted", "cold") are kept in the line's note.
const canonicalNames = new Set<string>()
const linked = recipes.map((recipe) => ({
  ...recipe,
  ingredients: recipe.ingredients.map((line) => {
    const { name, variant, dropped } = canonicalize(line.item, line.unit)
    canonicalNames.add(name)
    const notes = [line.note, ...dropped].filter((part): part is string =>
      Boolean(part)
    )
    return {
      ...line,
      ingredient: displayName(name),
      variant,
      unit:
        line.unit ?? (/garlic clove/i.test(line.item) ? 'clove' : undefined),
      note: [...new Set(notes)].join('; ') || undefined
    }
  })
}))
// "instant or active dry yeast" folds into one Yeast line: when an alternative
// resolves to the same ingredient as the line before it, join the two variants.
for (const recipe of linked) {
  const merged: typeof recipe.ingredients = []
  for (const line of recipe.ingredients) {
    const previous = merged.at(-1)
    if (
      line.alternative &&
      previous &&
      previous.ingredient === line.ingredient &&
      previous.variant &&
      line.variant
    ) {
      previous.variant = `${previous.variant} or ${line.variant}`
      continue
    }
    merged.push(line)
  }
  recipe.ingredients = merged
}
const catalog = buildCatalog(canonicalNames)

writeFileSync(`${dir}/plan-recipes.json`, JSON.stringify(linked))
writeFileSync(`${dir}/plan-catalog.json`, JSON.stringify(catalog))
console.log(`${catalog.length} catalog ingredients`)
console.log(
  `${recipes.length} recipes, ${recipes.reduce((n, r) => n + r.ingredients.length, 0)} ingredient rows, ` +
    `${recipes.filter((r) => !r.dateAdded).length} without a date`
)
