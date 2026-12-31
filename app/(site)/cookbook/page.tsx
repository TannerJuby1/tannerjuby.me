import { Stack } from '@mantine/core'
import type { Metadata } from 'next'

import { CookbookIndex } from '@/components/modules/cookbook/CookbookIndex'
import { TopoBackground } from '@/components/shared/primitives/TopoBackground'
import { PageContainer } from '@/components/shared/primitives/PageContainer'
import { PageHeader } from '@/components/shared/primitives/PageHeader'
import { buildRecipeCards } from '@/lib/cookbook/cards'
import { getIngredients, getRecipeLines, getRecipes } from '@/lib/notion/data'
import { buildPageMetadata } from '@/lib/metadata/metadata'
import { downloadLinks } from '@/lib/pdf/editions'
import { coverSrc } from '@/lib/notion/media'
import { cookbookPath } from '@/lib/notion/slug'

// the words on this page, in one place
const copy = {
  title: 'Ingredients and steps.',
  subtitle: 'Forget the 20 minute essay. Just the recipe.'
}

export const metadata: Metadata = buildPageMetadata({
  title: 'Cookbook',
  description: 'Ingredients and steps. Search and filter every recipe.',
  path: cookbookPath
})

// One hour, like the cached Notion reads. The filters live in the URL and are
// applied in the browser, so the page itself stays static.
export const revalidate = 3600
export const maxDuration = 60

export default async function CookbookPage() {
  const [recipes, lines, ingredients] = await Promise.all([
    getRecipes(),
    getRecipeLines(),
    getIngredients()
  ])

  return (
    <PageContainer py='xl'>
      <TopoBackground page='cookbook' />
      <Stack gap='lg'>
        <PageHeader title={copy.title} subtitle={copy.subtitle} />
        <CookbookIndex
          items={buildRecipeCards(recipes, lines, ingredients, coverSrc)}
          downloads={downloadLinks(recipes)}
        />
      </Stack>
    </PageContainer>
  )
}
