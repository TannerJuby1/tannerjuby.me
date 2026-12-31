import type { Block } from '../notion/blocks.ts'
import type { Ingredient, Recipe, RecipeLine } from '../notion/types.ts'
import type { EditionData } from './build.ts'
import { fetchCover } from './cover.ts'
import { selectRecipes, type Edition } from './editions.ts'

// Where an edition's content comes from: the cached Notion getters in the site
// (see data.ts), fakes in tests.
export interface EditionSource {
  getRecipes: () => Promise<Recipe[]>
  getRecipeLines: () => Promise<RecipeLine[]>
  getIngredients: () => Promise<Ingredient[]>
  getBody: (recipeId: string) => Promise<Block[]>
  getCoverBytes: (recipeId: string) => Promise<Uint8Array | undefined>
}

// Notion allows about three requests a second, so reads go four at a time.
export const readLimit = 4

async function mapLimit<T, R>(
  items: T[],
  limit: number,
  work: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = []
  let next = 0

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const index = next++

        results[index] = await work(items[index] as T)
      }
    })
  )

  return results
}

// Reads what the edition needs, once. Undefined when no recipe qualifies, so
// the caller can answer 404 without reading any page body.
export async function loadEditionData(
  edition: Edition,
  source: EditionSource
): Promise<EditionData | undefined> {
  const recipes = selectRecipes(edition, await source.getRecipes())

  if (recipes.length === 0) {
    return undefined
  }

  const [lines, ingredients] = await Promise.all([
    source.getRecipeLines(),
    source.getIngredients()
  ])
  const bodies = await mapLimit(recipes, readLimit, ({ id }) =>
    source.getBody(id)
  )
  const covers = await mapLimit(
    recipes.filter(({ hasCover }) => hasCover),
    readLimit,
    async (recipe) =>
      [recipe.id, await fetchCover(recipe, source.getCoverBytes)] as const
  )

  return {
    recipes,
    lines,
    ingredients,
    bodies: new Map(recipes.map(({ id }, index) => [id, bodies[index] ?? []])),
    covers: new Map(
      covers.flatMap(([id, bytes]) => (bytes ? [[id, bytes] as const] : []))
    )
  }
}
