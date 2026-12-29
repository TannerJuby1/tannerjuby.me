import { Badge, Button, Group, Stack, Text, Title } from '@mantine/core'
import type { ReactNode } from 'react'

import { portfolioIndexPath } from '../../../../lib/notion/slug'
import { safeProjectUrl } from '../../../../lib/portfolio/portfolio'
import { LinkAnchor } from '../../../shared/primitives/LinkAnchor'

export type ProjectDetailItem = {
  title: string
  types: string[]
  tags: string[]
  timeline: string
  project: string
  projectUrl?: string
}

type ProjectDetailProps = {
  item: ProjectDetailItem
  // the page body, already rendered
  children?: ReactNode
}

export function ProjectDetail({ item, children }: ProjectDetailProps) {
  const projectUrl = safeProjectUrl(item.projectUrl)

  return (
    <Stack gap='lg'>
      <LinkAnchor href={portfolioIndexPath} fw={600}>
        ← Back to portfolio
      </LinkAnchor>
      <Stack gap='xs'>
        <Title order={1}>{item.title}</Title>
        {item.types.length > 0 && (
          <Group gap='xs'>
            {item.types.map((type) => (
              <Badge key={type} variant='light'>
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
              <Badge key={tag} variant='outline' color='gray' size='sm'>
                {tag}
              </Badge>
            ))}
          </Group>
        )}
      </Stack>
      {projectUrl && (
        <Group>
          <Button
            component='a'
            href={projectUrl}
            target='_blank'
            rel='noopener noreferrer'
          >
            Open project ↗
          </Button>
        </Group>
      )}
      {children}
    </Stack>
  )
}
