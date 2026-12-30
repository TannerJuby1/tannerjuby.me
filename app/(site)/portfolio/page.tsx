import { Stack } from '@mantine/core'
import type { Metadata } from 'next'

import { PageContainer } from '@/components/shared/primitives/PageContainer'
import { PageHeader } from '@/components/shared/primitives/PageHeader'
import { PortfolioIndex } from '@/components/modules/portfolio/PortfolioIndex'
import { TopoBackground } from '@/components/shared/primitives/TopoBackground'
import { getPortfolioItems } from '@/lib/notion/data'
import { buildPageMetadata } from '@/lib/metadata/metadata'
import { coverSrc } from '@/lib/notion/media'
import { portfolioIndexPath } from '@/lib/notion/slug'

// the words on this page, in one place. The sub heading is placeholder copy for
// the owner to edit.
const copy = {
  title: 'Portfolio',
  subtitle: "Projects I've built and things worth reading."
}

export const metadata: Metadata = buildPageMetadata({
  title: 'Portfolio',
  description: 'Projects and reading, with search and filters.',
  path: portfolioIndexPath
})

// One hour, like the cached Notion reads. The filters live in the URL and are
// applied in the browser, so the page itself stays static.
export const revalidate = 3600
export const maxDuration = 60

export default async function PortfolioPage() {
  const items = await getPortfolioItems()

  return (
    <PageContainer py='xl'>
      <TopoBackground page='portfolio' />
      <Stack gap='lg'>
        <PageHeader title={copy.title} subtitle={copy.subtitle} />
        <PortfolioIndex
          items={items.map((item) => ({
            id: item.id,
            slug: item.slug,
            title: item.title,
            types: item.types,
            tags: item.tags,
            timeline: item.timeline,
            project: item.project,
            summary: item.summary,
            cover: coverSrc(item)
          }))}
        />
      </Stack>
    </PageContainer>
  )
}
