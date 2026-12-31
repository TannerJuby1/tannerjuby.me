import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { BlockRenderer } from '@/components/modules/blocks/BlockRenderer'
import { RecipePage } from '@/components/modules/recipe/RecipePage'
import { PageContainer } from '@/components/shared/primitives/PageContainer'
import { TopoBackground } from '@/components/shared/primitives/TopoBackground'
import {
  getIngredients,
  getRecipeBody,
  getRecipeLines,
  getRecipes
} from '@/lib/notion/data'
import { buildPageMetadata } from '@/lib/metadata/metadata'
import { coverSrc } from '@/lib/notion/media'
import { getRecipePath } from '@/lib/notion/slug'
import {
  groupLines,
  indexIngredients,
  linesForRecipe
} from '@/lib/recipes/ingredients'
import { toScalableSections } from '@/lib/recipes/display'

// One hour, like the cached Notion reads. A recipe added in Notion after the
// build is rendered on its first visit; `Published` off makes it a 404 after
// the next revalidation.
export const revalidate = 3600
export const dynamicParams = true
export const maxDuration = 60

type RecipePageProps = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  const recipes = await getRecipes()

  return recipes.filter((recipe) => recipe.slug).map(({ slug }) => ({ slug }))
}

async function findRecipe(slug: string) {
  return (await getRecipes()).find((recipe) => recipe.slug === slug)
}

export async function generateMetadata({
  params
}: RecipePageProps): Promise<Metadata> {
  const { slug } = await params
  const recipe = await findRecipe(slug)

  // The page calls notFound() for an unknown slug; metadata just needs a title.
  if (!recipe) {
    return { title: 'Not found' }
  }

  return buildPageMetadata({
    title: recipe.title,
    description: recipe.overview,
    path: getRecipePath(recipe.slug),
    image: coverSrc(recipe)
  })
}

export default async function CookbookRecipePage({ params }: RecipePageProps) {
  const { slug } = await params
  const recipe = await findRecipe(slug)

  if (!recipe) {
    notFound()
  }

  const [lines, ingredients, blocks] = await Promise.all([
    getRecipeLines(),
    getIngredients(),
    getRecipeBody(recipe.id)
  ])
  const sections = toScalableSections(
    groupLines(linesForRecipe(recipe.id, lines, indexIngredients(ingredients)))
  )

  return (
    <PageContainer py='xl'>
      <TopoBackground page='recipe' />
      <RecipePage
        recipe={{
          slug: recipe.slug,
          title: recipe.title,
          overview: recipe.overview,
          icon: recipe.icon,
          cover: coverSrc(recipe),
          types: recipe.types,
          tags: recipe.tags,
          servings: recipe.servings,
          totalMinutes: recipe.totalMinutes,
          sourceUrl: recipe.sourceUrl,
          originalAuthor: recipe.originalAuthor
        }}
        sections={sections}
      >
        <BlockRenderer blocks={blocks} />
      </RecipePage>
    </PageContainer>
  )
}
