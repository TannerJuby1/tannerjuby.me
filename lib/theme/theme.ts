import {
  createTheme,
  type CSSVariablesResolver,
  type MantineColorsTuple
} from '@mantine/core'

import { colorTokens, photoOpacity } from './tokens'

const { light, dark } = colorTokens
type Chip = (typeof light)['chip']

// Topo Dark and light tokens from docs/design/mockups/A-home-{dark,light}.html.
// Index 4 is the dark-mode accent and index 7 the light-mode accent.
const moss: MantineColorsTuple = [
  '#e6ede6',
  '#c4d2c9',
  '#9bb0a3',
  '#7d9488',
  '#4a5e53',
  '#33433a',
  '#212c26',
  '#18211d',
  '#121a16',
  '#0c120f'
]

const mint: MantineColorsTuple = [
  '#e3faf0',
  '#c9f3e0',
  '#9fe9c8',
  '#74efbb',
  '#49e9a6',
  '#2fc98a',
  '#1fa371',
  '#0e7a54',
  '#0a5f41',
  '#064530'
]

const cyan: MantineColorsTuple = [
  '#e0f8fb',
  '#c0eff6',
  '#94e5f0',
  '#66dcec',
  '#40d4e7',
  '#25b9cc',
  '#1299ab',
  '#0a8aa0',
  '#0a6c82',
  '#074d5d'
]

const ember: MantineColorsTuple = [
  '#fdf0e7',
  '#f6dccb',
  '#efc2a3',
  '#e8a479',
  '#e0814f',
  '#d06a36',
  '#c5622c',
  '#b95a26',
  '#8f441b',
  '#652f12'
]

export const theme = createTheme({
  colors: { dark: moss, mint, cyan, ember },
  primaryColor: 'mint',
  primaryShade: { light: 7, dark: 4 },
  white: '#fbfdfb',
  black: '#12302a',
  fontFamily: "'Space Grotesk', sans-serif",
  fontFamilyMonospace: "'JetBrains Mono', monospace",
  headings: {
    fontFamily: "'Space Grotesk', sans-serif",
    fontWeight: '600',
    // the one page title size, used by PageHeader on every inner page
    sizes: { h1: { fontSize: 'clamp(36px, 5vw, 60px)', lineHeight: '1.1' } }
  },
  defaultRadius: 'md',
  radius: { xs: '6px', sm: '8px', md: '10px', lg: '14px', xl: '20px' },
  breakpoints: { xs: '36em', sm: '48em', md: '62em', lg: '75em', xl: '88em' }
})

// Dark `variant='light'` fills for one palette: Mantine's default (the colour at
// about 10%) is almost the card colour, so chips and badges would vanish.
const darkLight = (name: string, chip: Chip) => ({
  [`--mantine-color-${name}-light`]: chip.fill,
  [`--mantine-color-${name}-light-hover`]: chip.hover,
  [`--mantine-color-${name}-light-color`]: chip.text
})

// `--cover-0-bg`, `--cover-0-fg` ... for the four card-tile colours
const coverVariables = (tiles: Array<{ bg: string; fg: string }>) =>
  Object.fromEntries(
    tiles.flatMap(({ bg, fg }, index) => [
      [`--cover-${index}-bg`, bg],
      [`--cover-${index}-fg`, fg]
    ])
  )

// The page background differs from the default (white/dark-7): use the mockup's.
// Step 13 adds the readable muted text, the visible dark chips, accent text that
// reads on the light page, and the topographic line colour.
export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: { '--photo-opacity': String(photoOpacity) },
  light: {
    '--mantine-color-body': light.body,
    '--mantine-color-dimmed': light.muted,
    // Mantine's outline buttons and `c='ember'` use shade 7, too pale for small text
    '--mantine-color-ember-text': light.emberText,
    '--mantine-color-ember-outline': light.emberText,
    '--mantine-color-cyan-text': light.cyanText,
    '--mantine-color-cyan-outline': light.cyanText,
    '--topo-line': light.topoLine,
    ...coverVariables(light.cover)
  },
  dark: {
    '--mantine-color-body': dark.body,
    '--mantine-color-dimmed': dark.muted,
    ...darkLight('mint', dark.chip),
    ...darkLight('cyan', dark.chipCyan),
    ...darkLight('ember', dark.chipEmber),
    // Mantine's dark outline is shade 0, near white
    '--mantine-color-ember-outline': dark.emberText,
    '--mantine-color-cyan-outline': dark.cyanText,
    // filter chips (components/shared/primitives/FilterChip)
    '--filter-chip-bg': dark.chip.fill,
    '--filter-chip-hover': dark.chip.hover,
    '--filter-chip-color': dark.chip.text,
    '--filter-chip-selected-bg': dark.selected.fill,
    '--filter-chip-selected-color': dark.selected.text,
    '--topo-line': dark.topoLine,
    ...coverVariables(dark.cover)
  }
})

// The key legacy next-themes stores its preference under (app/providers.tsx),
// so a visitor's light/dark choice carries between legacy and new pages.
export const themeStorageKey = 'theme'
