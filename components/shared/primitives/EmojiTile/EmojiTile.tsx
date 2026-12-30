import { Text } from '@mantine/core'

import { coverTone } from '../../../../lib/covers/covers'
import classes from './EmojiTile.module.scss'

type EmojiTileProps = {
  slug: string
  emoji: string
}

// A recipe's emoji on a rounded square in the card tile colour its slug picks,
// for the header of a recipe page that has no cover photo. Decorative: the
// title next to it already names the recipe.
export function EmojiTile({ slug, emoji }: EmojiTileProps) {
  return (
    <Text
      component='span'
      fz={36}
      lh={1}
      aria-hidden='true'
      data-emoji-tile=''
      data-tone={coverTone(slug)}
      className={classes.tile}
    >
      {emoji}
    </Text>
  )
}
