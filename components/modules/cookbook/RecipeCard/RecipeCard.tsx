import { Badge, Group, Stack, Text, Title } from '@mantine/core'

import type { RecipeCardData } from '../../../../lib/cookbook/cards'
import { getRecipePath } from '../../../../lib/notion/slug'
import { LinkCard } from '../../../shared/primitives/LinkCard'

export type RecipeCardItem = RecipeCardData

const maxTags = 3

export function RecipeCard({ item }: { item: RecipeCardItem }) {
  const meta = [
    item.servings ? `Serves ${item.servings}` : '',
    item.totalMinutes ? `${item.totalMinutes} min` : ''
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <LinkCard href={getRecipePath(item.slug)} h='100%'>
      <Stack gap='xs'>
        {item.icon && (
          <Text fz={32} lh={1} aria-hidden='true'>
            {item.icon}
          </Text>
        )}
        <Title order={3} fz='xl'>
          {item.title}
        </Title>
        {item.overview && <Text c='dimmed'>{item.overview}</Text>}
        {meta && (
          <Text fz='sm' c='dimmed'>
            {meta}
          </Text>
        )}
        {item.tags.length > 0 && (
          <Group gap={6}>
            {item.tags.slice(0, maxTags).map((tag) => (
              <Badge key={tag} variant='outline' color='gray' size='sm'>
                {tag}
              </Badge>
            ))}
          </Group>
        )}
      </Stack>
    </LinkCard>
  )
}
