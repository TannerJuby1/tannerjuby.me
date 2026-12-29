import { Container, Stack, Text, Title } from '@mantine/core'
import type { Metadata } from 'next'

import { CookbookIndex } from '@/components/modules/cookbook/CookbookIndex'
import { buildRecipeCards } from '@/lib/cookbook/cards'
import { getIngredients, getRecipeLines, getRecipes } from '@/lib/notion/data'

export const metadata: Metadata = {
  title: 'Cookbook',
  description: 'Ingredients and steps. Search and filter every recipe.'
}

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
    <Container size='lg' py='xl'>
      <Stack gap='lg'>
        <Stack gap='xs'>
          <Text size='sm' fw={600} tt='uppercase' c='cyan'>
            Juby Cookbook
          </Text>
          <Title order={1} fz='clamp(36px, 5vw, 60px)'>
            Ingredients and steps.
          </Title>
          <Text c='dimmed' fz='lg'>
            Forget the 20 minute essay. Just the recipe.
          </Text>
        </Stack>
        <CookbookIndex items={buildRecipeCards(recipes, lines, ingredients)} />
      </Stack>
    </Container>
  )
}
