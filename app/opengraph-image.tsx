import { ImageResponse } from 'next/og'

import { name } from '@/lib/config'
import { colorTokens } from '@/lib/theme/tokens'

// The one social image for every page without a Notion cover: the site name and
// tagline in the Topo Dark colours, in the default font. No Notion read and no
// photo, so it is generated once at build.
const tagline = 'Portfolio, cookbook and resume'

export const alt = `${name}: ${tagline}`
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const { body, text, muted, topoLine } = colorTokens.dark

export default function Image() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: 96,
        background: body,
        color: text,
        borderLeft: `24px solid ${topoLine}`
      }}
    >
      <div style={{ fontSize: 120, fontWeight: 700 }}>{name}</div>
      <div style={{ fontSize: 48, color: muted, marginTop: 24 }}>{tagline}</div>
    </div>,
    size
  )
}
