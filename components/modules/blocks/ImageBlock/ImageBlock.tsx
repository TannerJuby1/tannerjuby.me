import { Box, Text } from '@mantine/core'
import NextImage from 'next/image'

import type { RichRun } from '../../../../lib/notion/blocks'
import { RichText } from '../RichText'
import classes from './ImageBlock.module.scss'

type ImageBlockProps = {
  // A stable `/media/...` path (never a signed Notion URL).
  src: string
  caption: RichRun[]
}

// Notion does not report image sizes. These only reserve an aspect ratio until
// the file loads; the stylesheet's `height: auto` then follows the real one.
const hintWidth = 1200
const hintHeight = 800

export function ImageBlock({ src, caption }: ImageBlockProps) {
  const alt = caption.map((run) => run.text).join('')

  return (
    // Mantine has no figure component, so Box renders the semantic element.
    <Box component='figure' m={0}>
      <NextImage
        src={src}
        alt={alt}
        width={hintWidth}
        height={hintHeight}
        sizes='(min-width: 62em) 800px, 100vw'
        className={classes.image}
      />
      {caption.length > 0 && (
        <Text component='figcaption' size='sm' c='dimmed' mt='xs'>
          <RichText runs={caption} />
        </Text>
      )}
    </Box>
  )
}
