import {
  createTheme,
  type CSSVariablesResolver,
  type MantineColorsTuple
} from '@mantine/core'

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
  headings: { fontFamily: "'Space Grotesk', sans-serif", fontWeight: '600' },
  defaultRadius: 'md',
  radius: { xs: '6px', sm: '8px', md: '10px', lg: '14px', xl: '20px' },
  breakpoints: { xs: '36em', sm: '48em', md: '62em', lg: '75em', xl: '88em' }
})

// The page background differs from the default (white/dark-7): use the mockup's
export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: { '--mantine-color-body': '#eef3ee' },
  dark: { '--mantine-color-body': '#18211d' }
})

// The key legacy next-themes stores its preference under (app/providers.tsx),
// so a visitor's light/dark choice carries between legacy and new pages.
export const themeStorageKey = 'theme'
