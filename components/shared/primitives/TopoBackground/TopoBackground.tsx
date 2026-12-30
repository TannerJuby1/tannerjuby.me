import { Box } from '@mantine/core'

import { topoOpacity } from '../../../../lib/theme/tokens'
import {
  formatCaption,
  topoPlaceFor,
  topoSrc,
  type TopoPage
} from '../../../../lib/topo/topo'
import classes from './TopoBackground.module.scss'

// How strong each layer is: lib/theme/tokens.ts (`topoOpacity`), where a test
// keeps page text readable under all of them.
const opacity = topoOpacity

type TopoBackgroundProps = {
  page: TopoPage
  // page: a fixed layer filling the viewport behind everything, so the terrain
  // keeps its natural scale while the page scrolls over it; it also holds the
  // pins and the place caption.
  // hero: a stronger layer limited to the top of the page, behind the hero.
  variant?: 'page' | 'hero'
}

// Contour lines drawn from a terrain file (public/topo) as a CSS mask over the
// theme's `--topo-line` colour, so both colour schemes read as subtle.
export function TopoBackground({
  page,
  variant = 'page'
}: TopoBackgroundProps) {
  if (variant === 'hero') {
    return (
      <Box
        aria-hidden='true'
        data-topo=''
        className={classes.hero}
        // per-page values the stylesheet cannot know: which terrain and how strong
        style={{
          '--topo-image': `url(${topoSrc(page)})`,
          '--topo-opacity': opacity.hero
        }}
      />
    )
  }

  const place = topoPlaceFor(page)

  return (
    <Box aria-hidden='true' data-topo-layer='' className={classes.layer}>
      <Box
        data-topo=''
        className={classes.topo}
        // which terrain and how strong: values the stylesheet cannot know
        style={{
          '--topo-image': `url(${topoSrc(page)})`,
          '--topo-opacity': opacity.page
        }}
      />
      {/* the named peaks, passes and ski areas, drawn at build time into a
          second SVG of the same size, so the same mask places them exactly */}
      <Box
        data-topo-pins=''
        className={classes.pins}
        style={{
          '--topo-image': `url(/topo/${place.id}-pins.svg)`,
          '--topo-opacity': opacity.pins
        }}
      />
      <Box
        component='span'
        data-topo-caption=''
        className={classes.caption}
        // its strength, from the same constants as the layers
        style={{ '--topo-caption-opacity': opacity.caption }}
      >
        {formatCaption(place)}
      </Box>
    </Box>
  )
}
