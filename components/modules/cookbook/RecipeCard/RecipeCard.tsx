import { Badge, Group, Stack, Text, Title } from '@mantine/core'

import { cardChips } from '../../../../lib/cookbook/cookbook'
import type { RecipeCardData } from '../../../../lib/cookbook/cards'
import { getRecipePath } from '../../../../lib/notion/slug'
import { CardCover } from '../../../shared/primitives/CardCover'
import { LinkCard } from '../../../shared/primitives/LinkCard'

export type RecipeCardItem = RecipeCardData

const maxChips = 3

export function RecipeCard({ item }: { item: RecipeCardItem }) {
  const meta = [
    item.servings ? `Serves ${item.servings}` : '',
    item.totalMinutes ? `${item.totalMinutes} min` : ''
  ]
    .filter(Boolean)
    .join(' · ')

  const chips = cardChips(item.types, item.tags, maxChips)

  return (
    <LinkCard href={getRecipePath(item.slug)} h='100%'>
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
        {item.author && (
          <Text fz='sm' c='dimmed'>
            From {item.author}
          </Text>
        )}
        {item.overview && <Text c='dimmed'>{item.overview}</Text>}
        {meta && (
          <Text fz='sm' c='dimmed'>
            {meta}
          </Text>
        )}
        {chips.length > 0 && (
          <Group gap={6}>
            {chips.map(({ label, kind }) => (
              <Badge
                key={`${kind}-${label}`}
                variant='light'
                color={kind === 'type' ? 'cyan' : undefined}
                size='sm'
              >
                {label}
              </Badge>
            ))}
          </Group>
        )}
      </Stack>
    </LinkCard>
  )
}
