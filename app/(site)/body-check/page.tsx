import { Container, Stack, Title } from '@mantine/core'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { BlockRenderer } from '@/components/modules/blocks/BlockRenderer'
import {
  getPortfolioBody,
  getPortfolioItems,
  getRecipeBody,
  getRecipes
} from '@/lib/notion/data'

// Throwaway check page (deleted in step 9): every recipe and project body in
// one list, so each can be read in a browser. Development only.
export const metadata: Metadata = {
  title: 'Body check',
  robots: { index: false, follow: false }
}

export default async function BodyCheckPage() {
  if (process.env.NODE_ENV !== 'development') {
    notFound()
  }

  const [recipes, portfolioItems] = await Promise.all([
    getRecipes(),
    getPortfolioItems()
  ])

  // One page at a time: each body is several requests, and Notion allows about
  // three requests a second.
  const entries = []
  for (const { id, title, slug } of recipes) {
    entries.push({ id, title, slug, blocks: await getRecipeBody(id) })
  }
  for (const { id, title, slug } of portfolioItems) {
    entries.push({ id, title, slug, blocks: await getPortfolioBody(id) })
  }

  return (
    <Container size='md' py='xl'>
      <Stack gap='xl'>
        <Title order={1}>Body check ({entries.length} bodies)</Title>
        {entries.map((entry) => (
          <Stack key={entry.id} gap='md'>
            <Title order={2} c='dimmed'>
              {entry.title} ({entry.slug})
            </Title>
            <BlockRenderer blocks={entry.blocks} />
          </Stack>
        ))}
      </Stack>
    </Container>
  )
}
