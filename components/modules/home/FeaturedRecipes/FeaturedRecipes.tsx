import {
  Badge,
  Container,
  Group,
  SimpleGrid,
  Stack,
  Text,
  Title
} from '@mantine/core'

import { cookbookPath, getRecipePath } from '../../../../lib/notion/slug'
import { LinkAnchor } from '../../../shared/primitives/LinkAnchor'
import { LinkCard } from '../../../shared/primitives/LinkCard'
import { SectionHeading } from '../../../shared/primitives/SectionHeading'

export type FeaturedRecipe = {
  id: string
  slug: string
  title: string
  overview: string
  tags: string[]
}

export function FeaturedRecipes({ items }: { items: FeaturedRecipe[] }) {
  if (items.length === 0) {
    return null
  }

  return (
    <Container size='lg' py='xl' component='section'>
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
              <Title order={3} fz='xl'>
                {item.title}
              </Title>
              {item.overview && <Text c='dimmed'>{item.overview}</Text>}
              {item.tags.length > 0 && (
                <Group gap='xs'>
                  {item.tags.map((tag) => (
                    <Badge key={tag} variant='light' color='cyan'>
                      {tag}
                    </Badge>
                  ))}
                </Group>
              )}
            </Stack>
          </LinkCard>
        ))}
      </SimpleGrid>
    </Container>
  )
}
