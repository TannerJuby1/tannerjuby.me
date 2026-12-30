import type { Ingredient, RecipeLine } from '../notion/types.ts'

export interface ResolvedLine {
  line: RecipeLine
  ingredient: Ingredient
}

export interface LineSection {
  // "Wet Ingredients", or "" for a recipe that is one list.
  group: string
  lines: ResolvedLine[]
}

export function indexIngredients(
  ingredients: Ingredient[]
): Map<string, Ingredient> {
  return new Map(ingredients.map((ingredient) => [ingredient.id, ingredient]))
}

// One recipe's lines in the order written, each with its ingredient. A line
// whose ingredient is not readable (unshared, deleted) is skipped, not shown
// as a blank.
export function linesForRecipe(
  recipeId: string,
  lines: RecipeLine[],
  ingredients: Map<string, Ingredient>
): ResolvedLine[] {
  return lines
    .filter((line) => line.recipeId === recipeId)
    .sort((a, b) => a.order - b.order)
    .flatMap((line) => {
      const ingredient = ingredients.get(line.ingredientId)
      return ingredient ? [{ line, ingredient }] : []
    })
}

// Sections in the order they first appear. Lines of the same group that are not
// next to each other still land together.
export function groupLines(lines: ResolvedLine[]): LineSection[] {
  const sections = new Map<string, LineSection>()

  for (const resolved of lines) {
    const group = resolved.line.group
    const section = sections.get(group) ?? { group, lines: [] }
    section.lines.push(resolved)
    sections.set(group, section)
  }

  return [...sections.values()]
}

// The ingredient and its parents, nearest first (Dark brown sugar is no longer a
// catalog entry, but Brown sugar -> Sugar still is). "Have butter" should
// satisfy a recipe that wants unsalted butter, so matching walks this chain.
export function ingredientAncestors(
  id: string,
  ingredients: Map<string, Ingredient>
): Ingredient[] {
  const chain: Ingredient[] = []
  const seen = new Set<string>()
  let current = ingredients.get(id)

  while (current && !seen.has(current.id)) {
    seen.add(current.id)
    chain.push(current)
    current = current.parentId ? ingredients.get(current.parentId) : undefined
  }

  return chain
}
