import { Container, Stack, Title } from '@mantine/core'
import type { Metadata } from 'next'

import { PortfolioIndex } from '@/components/modules/portfolio/PortfolioIndex'
import { getPortfolioItems } from '@/lib/notion/data'

export const metadata: Metadata = {
  title: 'Portfolio',
  description: 'Projects and reading, with search and filters.'
}

// One hour, like the cached Notion reads. The filters live in the URL and are
// applied in the browser, so the page itself stays static.
export const revalidate = 3600
export const maxDuration = 60

export default async function PortfolioPage() {
  const items = await getPortfolioItems()

  return (
    <Container size='lg' py='xl'>
      <Stack gap='lg'>
        <Title order={1}>Portfolio</Title>
        <PortfolioIndex
          items={items.map(
            ({ id, slug, title, types, tags, timeline, project, summary }) => ({
              id,
              slug,
              title,
              types,
              tags,
              timeline,
              project,
              summary
            })
          )}
        />
      </Stack>
    </Container>
  )
}
