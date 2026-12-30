import { Card, Text } from '@mantine/core'

import type { RichRun } from '../../../../lib/notion/blocks'
import { RichText } from '../RichText'

type BookmarkBlockProps = {
  url: string
  caption: RichRun[]
}

function hostOf(url: string) {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

// A link card from what the block already holds (no preview is fetched).
export function BookmarkBlock({ url, caption }: BookmarkBlockProps) {
  return (
    <Card
      component='a'
      href={url}
      target='_blank'
      rel='noopener noreferrer'
      withBorder
      radius='md'
      padding='md'
    >
      <Text fw={500} c='cyan'>
        {caption.length > 0 ? <RichText runs={caption} /> : url}
      </Text>
      <Text size='sm' c='dimmed'>
        {hostOf(url)}
      </Text>
    </Card>
  )
}
