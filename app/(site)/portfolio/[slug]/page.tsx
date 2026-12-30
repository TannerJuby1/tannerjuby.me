import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { BlockRenderer } from '@/components/modules/blocks/BlockRenderer'
import { ProjectDetail } from '@/components/modules/portfolio/ProjectDetail'
import { PageContainer } from '@/components/shared/primitives/PageContainer'
import { TopoBackground } from '@/components/shared/primitives/TopoBackground'
import { getPortfolioBody, getPortfolioItems } from '@/lib/notion/data'
import { collectHeadings } from '@/lib/notion/headings'
import { buildPageMetadata } from '@/lib/metadata/metadata'
import { coverSrc } from '@/lib/notion/media'
import { getProjectPath } from '@/lib/notion/slug'
import { findProject } from '@/lib/portfolio/portfolio'

// One hour, like the cached Notion reads. A project added in Notion after the
// build is rendered on its first visit; `Published` off makes it a 404 after
// the next revalidation.
export const revalidate = 3600
export const dynamicParams = true
export const maxDuration = 60

type ProjectPageProps = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  const items = await getPortfolioItems()

  return items.filter((item) => item.slug).map(({ slug }) => ({ slug }))
}

export async function generateMetadata({
  params
}: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params
  const item = findProject(await getPortfolioItems(), slug)

  // The page calls notFound() for an unknown slug; metadata just needs a title.
  if (!item) {
    return { title: 'Not found' }
  }

  return buildPageMetadata({
    title: item.title,
    description: item.summary,
    path: getProjectPath(item.slug),
    image: coverSrc(item)
  })
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params
  const item = findProject(await getPortfolioItems(), slug)

  if (!item) {
    notFound()
  }

  const blocks = await getPortfolioBody(item.id)

  return (
    <PageContainer py='xl'>
      <TopoBackground page='project' />
      <ProjectDetail
        item={{ ...item, cover: coverSrc(item) }}
        headings={collectHeadings(blocks)}
      >
        <BlockRenderer blocks={blocks} />
      </ProjectDetail>
    </PageContainer>
  )
}
