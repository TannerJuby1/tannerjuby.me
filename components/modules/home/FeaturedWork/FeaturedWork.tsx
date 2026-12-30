import { Badge, Group, SimpleGrid, Stack, Text, Title } from '@mantine/core'

import { getProjectPath, portfolioIndexPath } from '../../../../lib/notion/slug'
import { CardCover } from '../../../shared/primitives/CardCover'
import { PageContainer } from '../../../shared/primitives/PageContainer'
import { LinkAnchor } from '../../../shared/primitives/LinkAnchor'
import { LinkCard } from '../../../shared/primitives/LinkCard'
import { SectionHeading } from '../../../shared/primitives/SectionHeading'

export type FeaturedWorkItem = {
  id: string
  slug: string
  title: string
  summary: string
  types: string[]
  cover?: string
}

export function FeaturedWork({ items }: { items: FeaturedWorkItem[] }) {
  if (items.length === 0) {
    return null
  }

  return (
    <PageContainer py='xl' component='section'>
      <Group justify='space-between' align='flex-end' mb='lg'>
        <SectionHeading>Selected work</SectionHeading>
        <LinkAnchor href={portfolioIndexPath} fw={600}>
          All work →
        </LinkAnchor>
      </Group>
      <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }}>
        {items.map((item) => (
          <LinkCard key={item.id} href={getProjectPath(item.slug)}>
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
              {item.summary && <Text c='dimmed'>{item.summary}</Text>}
              {item.types.length > 0 && (
                <Group gap='xs'>
                  {item.types.map((type) => (
                    <Badge key={type} variant='light' color='cyan'>
                      {type}
                    </Badge>
                  ))}
                </Group>
              )}
            </Stack>
          </LinkCard>
        ))}
      </SimpleGrid>
    </PageContainer>
  )
}
