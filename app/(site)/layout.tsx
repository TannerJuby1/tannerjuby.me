// Mantine's stylesheet loads only for routes under this group; legacy pages never get it
import '@mantine/core/styles.css'

import { ColorSchemeScript } from '@mantine/core'
import { JetBrains_Mono, Space_Grotesk } from 'next/font/google'
import type { ReactNode } from 'react'

import { SiteProviders } from '@/components/templates/SiteProviders'
import { themeStorageKey } from '@/lib/theme/theme'

const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], display: 'swap' })
const jetBrainsMono = JetBrains_Mono({ subsets: ['latin'], display: 'swap' })

// The root layout owns <html> and <body>, so the color scheme script runs from
// here, inside <body>, and sets data-mantine-color-scheme before first paint.
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <ColorSchemeScript
        defaultColorScheme='auto'
        localStorageKey={themeStorageKey}
      />
      <SiteProviders
        fontFamily={spaceGrotesk.style.fontFamily}
        monoFontFamily={jetBrainsMono.style.fontFamily}
      >
        {children}
      </SiteProviders>
    </>
  )
}
