import type { Block } from '../notion/blocks.ts'
import type { Ingredient, Recipe, RecipeLine } from '../notion/types.ts'
import { groupRecipesByType } from '../cookbook/cookbook.ts'
import { formatMinutes } from '../recipes/display.ts'
import { indexIngredients, linesForRecipe } from '../recipes/ingredients.ts'
import { coverWidth } from './cover.ts'
import { selectRecipes, type Edition } from './editions.ts'
import { buildContents, type ContentsEntry, type TypeGroup } from './plan.ts'
import {
  bodyBlocks,
  ingredientTexts,
  pdfSafe,
  type IngredientText,
  type PdfBlock
} from './text.ts'

// What the document draws for one recipe. Plain text and photo bytes only: no
// id reaches the PDF (the id is the renderer's key for page numbers).
export interface PdfRecipe {
  id: string
  title: string
  types: string[]
  author: string
  facts: string
  ingredients: IngredientText[]
  body: PdfBlock[]
  cover?: Uint8Array
}

export interface PdfModel {
  title: string
  subtitle: string
  date: string
  groups: TypeGroup<PdfRecipe>[]
  contents: ContentsEntry[]
}

export interface RenderResult {
  bytes: Uint8Array
  // the page a group heading (`groupKey`) or recipe (its id) starts on
  pageOf: Map<string, number>
  pages: number
}

// Everything an edition is made from, read once by the caller. Covers are
// already prepared (see cover.ts).
export interface EditionData {
  recipes: Recipe[]
  lines: RecipeLine[]
  ingredients: Ingredient[]
  bodies: Map<string, Block[]>
  covers: Map<string, Uint8Array>
}

export interface BuildDeps {
  render: (model: PdfModel) => Promise<RenderResult>
  shrinkCover: (bytes: Uint8Array, width: number) => Promise<Uint8Array>
  now: Date
  warn?: (message: string) => void
}

export const sizeLimit = 4 * 1024 * 1024
const smallerCoverWidth = 360

// Photos at 600 px, then 360 px, then none, until the file fits the limit. The
// last attempt is returned even when it is still over (and a warning says so),
// so a download never fails because of size; a test is what notices.
export async function fitToLimit<T extends { bytes: Uint8Array }>(
  render: (width: number | undefined) => Promise<T>,
  limit = sizeLimit,
  warn: (message: string) => void = console.warn
): Promise<T> {
  let result = await render(coverWidth)

  for (const width of [smallerCoverWidth, undefined]) {
    if (result.bytes.length <= limit) {
      return result
    }
    result = await render(width)
  }

  if (result.bytes.length > limit) {
    warn(`PDF is ${result.bytes.length} bytes, over the ${limit} limit.`)
  }

  return result
}

export const formatDate = (date: Date) =>
  date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC'
  })

function factsLine(recipe: Recipe): string {
  return [
    recipe.totalMinutes && `Total time ${formatMinutes(recipe.totalMinutes)}`,
    recipe.servings && `Serves ${recipe.servings}`
  ]
    .filter(Boolean)
    .join(' · ')
}

// Contents entries need the page numbers that the layout itself decides, so:
// lay out once with placeholders, read where each recipe starts, then lay out
// again with those numbers. Contents has the same number of lines both times,
// so nothing moves; a third pass runs only if something somehow did.
async function renderWithContents(
  model: Omit<PdfModel, 'contents'>,
  render: BuildDeps['render']
): Promise<RenderResult> {
  let pageOf: (key: string) => number = () => 0
  let result = await render({
    ...model,
    contents: buildContents(model.groups, pageOf)
  })

  for (let pass = 0; pass < 2; pass += 1) {
    const known = result.pageOf
    pageOf = (key) => known.get(key) ?? 0
    const next = await render({
      ...model,
      contents: buildContents(model.groups, pageOf)
    })
    const settled = [...next.pageOf].every(
      ([key, page]) => known.get(key) === page
    )

    result = next
    if (settled) {
      break
    }
  }

  return result
}

export async function buildEdition(
  edition: Edition,
  data: EditionData,
  deps: BuildDeps
): Promise<{ bytes: Uint8Array; pages: number }> {
  const ingredients = indexIngredients(data.ingredients)
  const recipes = selectRecipes(edition, data.recipes)
  const base = recipes.map((recipe) => ({
    id: recipe.id,
    title: pdfSafe(recipe.title),
    types: recipe.types,
    author: pdfSafe(recipe.originalAuthor),
    facts: factsLine(recipe),
    ingredients: ingredientTexts(
      linesForRecipe(recipe.id, data.lines, ingredients)
    ),
    body: bodyBlocks(data.bodies.get(recipe.id) ?? [])
  }))

  const attempt = async (width: number | undefined) => {
    const covers = new Map<string, Uint8Array>()

    for (const [id, bytes] of data.covers) {
      if (width === undefined) {
        break
      }
      covers.set(
        id,
        width >= coverWidth ? bytes : await deps.shrinkCover(bytes, width)
      )
    }

    const withCovers: PdfRecipe[] = base.map((recipe) => ({
      ...recipe,
      cover: covers.get(recipe.id)
    }))

    return renderWithContents(
      {
        title: edition.title,
        subtitle: 'Recipes from the Juby family',
        date: formatDate(deps.now),
        groups: groupRecipesByType(withCovers)
      },
      deps.render
    )
  }

  const { bytes, pages } = await fitToLimit(attempt, sizeLimit, deps.warn)

  return { bytes, pages }
}
