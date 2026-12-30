import { Badge, Group, Stack, Text, Title } from '@mantine/core'

import { getProjectPath } from '../../../../lib/notion/slug'
import { CardCover } from '../../../shared/primitives/CardCover'
import { LinkCard } from '../../../shared/primitives/LinkCard'

export type ProjectCardItem = {
  slug: string
  title: string
  types: string[]
  tags: string[]
  timeline: string
  project: string
  summary: string
  // the stable `/media/page/...` path, when the project has a Notion cover
  cover?: string
}

const maxTags = 4

export function ProjectCard({ item }: { item: ProjectCardItem }) {
  const meta = [item.timeline, item.project].filter(Boolean).join(' · ')

  return (
    <LinkCard href={getProjectPath(item.slug)} h='100%'>
      <Stack gap='xs'>
        <CardCover
          kind='project'
          slug={item.slug}
          title={item.title}
          cover={item.cover}
        />
        <Title order={3} fz='xl'>
          {item.title}
        </Title>
        {item.types.length > 0 && (
          <Group gap='xs'>
            {item.types.map((type) => (
              <Badge key={type} variant='light' color='cyan'>
                {type}
              </Badge>
            ))}
          </Group>
        )}
        {meta && (
          <Text fz='sm' c='dimmed'>
            {meta}
          </Text>
        )}
        {item.summary && <Text>{item.summary}</Text>}
        {item.tags.length > 0 && (
          <Group gap={6}>
            {item.tags.slice(0, maxTags).map((tag) => (
              <Badge key={tag} variant='light' size='sm'>
                {tag}
              </Badge>
            ))}
          </Group>
        )}
      </Stack>
    </LinkCard>
  )
}
