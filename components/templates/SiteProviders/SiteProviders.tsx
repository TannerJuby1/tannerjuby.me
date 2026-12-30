'use client'

import {
  MantineProvider,
  type MantineColorScheme,
  type MantineColorSchemeManager
} from '@mantine/core'
import type { ReactNode } from 'react'

import {
  cssVariablesResolver,
  theme,
  themeStorageKey
} from '../../../lib/theme/theme'

// next-themes saves "system" where Mantine says "auto"; every other value is shared as is
const fromStored = (value: string | null): MantineColorScheme | null =>
  value === 'system'
    ? 'auto'
    : value === 'light' || value === 'dark'
      ? value
      : null

let onStorage: ((event: StorageEvent) => void) | undefined

const colorSchemeManager: MantineColorSchemeManager = {
  // Same guards as Mantine's own manager: no window on the server, and
  // storage can throw when the browser blocks it.
  get: (defaultValue) => {
    if (typeof window === 'undefined') {
      return defaultValue
    }

    try {
      return (
        fromStored(window.localStorage.getItem(themeStorageKey)) ?? defaultValue
      )
    } catch {
      return defaultValue
    }
  },
  set: (value) => {
    try {
      window.localStorage.setItem(
        themeStorageKey,
        value === 'auto' ? 'system' : value
      )
    } catch (err) {
      console.warn('Unable to save the color scheme.', err)
    }
  },
  subscribe: (onUpdate) => {
    onStorage = (event) => {
      const value = fromStored(event.newValue)

      if (event.key === themeStorageKey && value) {
        onUpdate(value)
      }
    }
    window.addEventListener('storage', onStorage)
  },
  unsubscribe: () => {
    if (onStorage) {
      window.removeEventListener('storage', onStorage)
    }
  },
  clear: () => {
    try {
      window.localStorage.removeItem(themeStorageKey)
    } catch {}
  }
}

type SiteProvidersProps = {
  children: ReactNode
  // next/font family names, known only to the layout that loads the fonts
  fontFamily: string
  monoFontFamily: string
}

export function SiteProviders({
  children,
  fontFamily,
  monoFontFamily
}: SiteProvidersProps) {
  return (
    <MantineProvider
      theme={{
        ...theme,
        fontFamily,
        fontFamilyMonospace: monoFontFamily,
        headings: { ...theme.headings, fontFamily }
      }}
      cssVariablesResolver={cssVariablesResolver}
      colorSchemeManager={colorSchemeManager}
      defaultColorScheme='auto'
    >
      {children}
    </MantineProvider>
  )
}
