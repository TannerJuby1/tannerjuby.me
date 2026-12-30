import { Box } from '@mantine/core'
import NextImage from 'next/image'

import classes from './CoverBanner.module.scss'

type CoverBannerProps = {
  // the stable `/media/page/...` path, built on the server
  cover?: string
}

// The header of a recipe or project page that has a Notion cover: a 16:9 banner
// with the page colour fading over its lower edge. Without a cover there is
// nothing: no strip and no gap. The title sits right below, so the photo is
// decorative.
export function CoverBanner({ cover }: CoverBannerProps) {
  if (!cover) {
    return null
  }

  return (
    <Box className={classes.banner}>
      <NextImage
        src={cover}
        alt=''
        fill
        loading='eager'
        fetchPriority='high'
        sizes='(min-width: 62em) 960px, 100vw'
        className={classes.photo}
      />
      <Box aria-hidden='true' data-banner-fade='' className={classes.fade} />
    </Box>
  )
}
