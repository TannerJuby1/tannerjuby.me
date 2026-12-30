import { Group, Stack, Text, Title } from '@mantine/core'

import type { Block } from '../../../../lib/notion/blocks'
import { portfolioIndexPath } from '../../../../lib/notion/slug'
import type { ResumeEntry } from '../../../../lib/notion/types'
import { entryMeta } from '../../../../lib/resume/resume'
import { LinkAnchor } from '../../../shared/primitives/LinkAnchor'
import { BlockRenderer } from '../../blocks/BlockRenderer'

type ResumeEntryItemProps = {
  entry: ResumeEntry
  // the entry's page body (its bullets); empty when the entry has none
  blocks: Block[]
}

export function ResumeEntryItem({ entry, blocks }: ResumeEntryItemProps) {
  return (
    <Stack gap='xs' component='article'>
      <Title order={3} fz='lg'>
        {entry.role}
      </Title>
      <Group gap='sm'>
        <Text c='dimmed'>{entryMeta(entry)}</Text>
        {entry.linkToPortfolio && (
          <LinkAnchor href={portfolioIndexPath} fw={600}>
            Portfolio →
          </LinkAnchor>
        )}
      </Group>
      {blocks.length > 0 && <BlockRenderer blocks={blocks} />}
    </Stack>
  )
}
