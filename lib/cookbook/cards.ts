import { indexIngredients, linesForRecipe } from '../recipes/ingredients.ts'
import type { Ingredient, Recipe, RecipeLine } from '../notion/types.ts'
import { buildSearchText } from './cookbook.ts'

export type RecipeCardData = {
  id: string
  slug: string
  title: string
  overview: string
  tags: string[]
  servings?: number
  totalMinutes?: number
  icon?: string
  searchText: string
}

// The plain props the client index receives. Built on the server so the client
// never sees ingredient ids, recipe lines, covers or source links: only the
// text that search needs.
export function buildRecipeCards(
  recipes: Recipe[],
  lines: RecipeLine[],
  ingredients: Ingredient[]
): RecipeCardData[] {
  const byId = indexIngredients(ingredients)

  return recipes.map((recipe) => {
    const names = linesForRecipe(recipe.id, lines, byId).flatMap(
      ({ ingredient }) => [ingredient.name, ...ingredient.aliases]
    )

    return {
      id: recipe.id,
      slug: recipe.slug,
      title: recipe.title,
      overview: recipe.overview,
      tags: recipe.tags,
      servings: recipe.servings,
      totalMinutes: recipe.totalMinutes,
      icon: recipe.icon,
      searchText: buildSearchText(recipe, names)
    }
  })
}
