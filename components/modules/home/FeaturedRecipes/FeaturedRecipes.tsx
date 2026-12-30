import { Badge, Group, SimpleGrid, Stack, Text, Title } from '@mantine/core'

import { cardChips } from '../../../../lib/cookbook/cookbook'
import { cookbookPath, getRecipePath } from '../../../../lib/notion/slug'
import { CardCover } from '../../../shared/primitives/CardCover'
import { PageContainer } from '../../../shared/primitives/PageContainer'
import { LinkAnchor } from '../../../shared/primitives/LinkAnchor'
import { LinkCard } from '../../../shared/primitives/LinkCard'
import { SectionHeading } from '../../../shared/primitives/SectionHeading'

const maxChips = 3

export type FeaturedRecipe = {
  id: string
  slug: string
  title: string
  overview: string
  types: string[]
  tags: string[]
  icon?: string
  cover?: string
}

export function FeaturedRecipes({ items }: { items: FeaturedRecipe[] }) {
  if (items.length === 0) {
    return null
  }

  return (
    <PageContainer py='xl' component='section'>
      <Group justify='space-between' align='flex-end' mb='lg'>
        <SectionHeading>From the cookbook</SectionHeading>
        <LinkAnchor href={cookbookPath} fw={600}>
          Full cookbook →
        </LinkAnchor>
      </Group>
      <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }}>
        {items.map((item) => (
          <LinkCard key={item.id} href={getRecipePath(item.slug)}>
            <Stack gap='xs'>
              <CardCover
                kind='recipe'
                slug={item.slug}
                title={item.title}
                tags={[...item.types, ...item.tags]}
                icon={item.icon}
                cover={item.cover}
              />
              <Title order={3} fz='xl'>
                {item.title}
              </Title>
              {item.overview && <Text c='dimmed'>{item.overview}</Text>}
              {(item.types.length > 0 || item.tags.length > 0) && (
                <Group gap='xs'>
                  {cardChips(item.types, item.tags, maxChips).map(
                    ({ label, kind }) => (
                      <Badge
                        key={`${kind}-${label}`}
                        variant='light'
                        color={kind === 'type' ? 'cyan' : undefined}
                      >
                        {label}
                      </Badge>
                    )
                  )}
                </Group>
              )}
            </Stack>
          </LinkCard>
        ))}
      </SimpleGrid>
    </PageContainer>
  )
}
