import { Box, Text } from '@mantine/core'
import NextImage from 'next/image'

import {
  coverInitial,
  coverTone,
  topicEmoji
} from '../../../../lib/covers/covers'
import { topoTileFor } from '../../../../lib/topo/topo'
import classes from './CardCover.module.scss'

type CardCoverProps = {
  kind: 'recipe' | 'project'
  slug: string
  title: string
  // recipes: the tags pick the emoji; the row's own Notion icon wins when set
  tags?: string[]
  icon?: string
  // the stable `/media/page/...` path, built on the server; absent when the
  // row has no Notion-hosted cover
  cover?: string
}

// The top of a card: the cover photo, else an emoji tile (recipes) or a topo
// tile with the title's initial (projects). The card's link already names the
// item, so everything here is decorative.
export function CardCover({
  kind,
  slug,
  title,
  tags = [],
  icon,
  cover
}: CardCoverProps) {
  if (cover) {
    return (
      <Box className={classes.frame}>
        <NextImage
          src={cover}
          alt=''
          fill
          sizes='(min-width: 62em) 360px, (min-width: 36em) 50vw, 100vw'
          className={classes.photo}
        />
      </Box>
    )
  }

  const tone = coverTone(slug)

  if (kind === 'recipe') {
    return (
      <Box className={classes.frame}>
        <Text
          component='span'
          fz={44}
          lh={1}
          aria-hidden='true'
          data-cover-tile=''
          data-tone={tone}
          className={classes.tile}
        >
          {icon ?? topicEmoji(tags, title)}
        </Text>
      </Box>
    )
  }

  const tile = topoTileFor(slug)

  return (
    <Box className={classes.frame}>
      <Text
        component='span'
        fz={44}
        fw={700}
        lh={1}
        aria-hidden='true'
        data-cover-tile=''
        data-topo-tile=''
        data-tone={tone}
        className={classes.tile}
        // this card's tile, offset and mirroring: values only its slug knows
        style={{
          '--tile-image': `url(${tile.src})`,
          '--tile-x': `${tile.x}%`,
          '--tile-y': `${tile.y}%`,
          '--tile-flip': tile.flip ? -1 : 1
        }}
      >
        <Text component='span' inherit className={classes.glyph}>
          {coverInitial(title)}
        </Text>
      </Text>
    </Box>
  )
}
