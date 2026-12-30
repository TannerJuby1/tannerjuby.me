import { Badge, Box, Group, Stack, Text } from '@mantine/core'
import type { ReactNode } from 'react'

import {
  minHeadingsForToc,
  type HeadingInfo
} from '../../../../lib/notion/headings'
import { portfolioIndexPath } from '../../../../lib/notion/slug'
import { safeHttpsUrl } from '../../../../lib/safe-url'
import { CoverBanner } from '../../../shared/primitives/CoverBanner'
import { OutLinkButton } from '../../../shared/primitives/OutLinkButton'
import { LinkAnchor } from '../../../shared/primitives/LinkAnchor'
import { PageHeader } from '../../../shared/primitives/PageHeader'
import { ProjectToc } from '../ProjectToc'
import classes from './ProjectDetail.module.scss'

export type ProjectDetailItem = {
  title: string
  summary?: string
  types: string[]
  tags: string[]
  timeline: string
  project: string
  projectUrl?: string
  // the stable `/media/page/...` path, when the project has a Notion cover
  cover?: string
}

type ProjectDetailProps = {
  item: ProjectDetailItem
  // the body's headings, for the table of contents
  headings?: HeadingInfo[]
  // the page body, already rendered
  children?: ReactNode
}

export function ProjectDetail({
  item,
  headings = [],
  children
}: ProjectDetailProps) {
  const projectUrl = safeHttpsUrl(item.projectUrl)
  const showToc = headings.length >= minHeadingsForToc

  return (
    <Stack gap='lg'>
      <LinkAnchor href={portfolioIndexPath} fw={600}>
        ← Back to portfolio
      </LinkAnchor>
      <CoverBanner cover={item.cover} />
      <Stack gap='xs'>
        <PageHeader title={item.title} subtitle={item.summary || undefined} />
        {item.types.length > 0 && (
          <Group gap='xs'>
            {item.types.map((type) => (
              <Badge key={type} variant='light' color='cyan'>
                {type}
              </Badge>
            ))}
          </Group>
        )}
        {item.timeline && <Text c='dimmed'>{item.timeline}</Text>}
        {item.project && <Text c='dimmed'>{item.project}</Text>}
        {item.tags.length > 0 && (
          <Group gap={6}>
            {item.tags.map((tag) => (
              <Badge key={tag} variant='light' size='sm'>
                {tag}
              </Badge>
            ))}
          </Group>
        )}
      </Stack>
      {projectUrl && (
        <Group>
          <OutLinkButton href={projectUrl}>Open project ↗</OutLinkButton>
        </Group>
      )}
      <Box className={classes.article} data-toc={showToc ? '' : undefined}>
        <Box id='project-body'>{children}</Box>
        {showToc && <ProjectToc headings={headings} />}
      </Box>
    </Stack>
  )
}
