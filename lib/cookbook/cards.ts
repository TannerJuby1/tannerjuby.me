import { indexIngredients, linesForRecipe } from '../recipes/ingredients.ts'
import type { Ingredient, Recipe, RecipeLine } from '../notion/types.ts'
import { buildSearchText } from './cookbook.ts'

export type RecipeCardData = {
  id: string
  slug: string
  title: string
  overview: string
  types: string[]
  tags: string[]
  // the Original Author: the author filter reads it and the card shows "From <name>"
  author: string
  servings?: number
  totalMinutes?: number
  icon?: string
  // the stable `/media/page/...` path, when the recipe has a Notion cover
  cover?: string
  searchText: string
}

// The plain props the client index receives. Built on the server so the client
// never sees ingredient ids, recipe lines or source links: only the text that
// search needs, and a cover's stable path (built by the caller, never a signed
// Notion URL).
export function buildRecipeCards(
  recipes: Recipe[],
  lines: RecipeLine[],
  ingredients: Ingredient[],
  coverOf: (recipe: Recipe) => string | undefined = () => undefined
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
      types: recipe.types,
      tags: recipe.tags,
      author: recipe.originalAuthor,
      servings: recipe.servings,
      totalMinutes: recipe.totalMinutes,
      icon: recipe.icon,
      cover: coverOf(recipe),
      searchText: buildSearchText(recipe, names)
    }
  })
}
