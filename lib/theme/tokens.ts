// The colour decisions of step 13 (see docs/design/step13-options.html), as
// constants so a unit test can measure their contrast and `theme.ts` can feed
// them to Mantine's CSS variables. Nothing here imports Mantine.

// Photos (hero slides, cover banners) are drawn at this opacity so the fixed
// topographic layer shows faintly through them. One value, set as `--photo-opacity`.
export const photoOpacity = 0.88

// How strong the topographic layers are, as the opacity of the line colour:
// the contour lines behind pages and behind the hero, the pin labels (about
// 1.8 times the lines: at 2x muted text falls under 4.5:1 where a label crosses a line) and the place caption. A test
// checks page text stays readable under all of them, so raising one fails it.
export const topoOpacity = {
  page: 0.07,
  hero: 0.12,
  pins: 0.125,
  caption: 0.125
}

type Chip = { fill: string; hover: string; text: string }

type Mode = {
  body: string
  card: string
  // body text (Mantine's `--mantine-color-text`: the theme's black, and moss[0])
  text: string
  // secondary text (Mantine's `dimmed`)
  muted: string
  // small text in the accent colours (`c='ember'`, `c='cyan'`, `c='mint'`)
  emberText: string
  cyanText: string
  mintText: string
  // `variant='light'` badges: green for tags, cyan for project types, orange
  chip: Chip
  chipCyan: Chip
  chipEmber: Chip
  // the colour of the contour lines (`--topo-line`)
  topoLine: string
  // the four card-tile colours (background and the emoji or initial on it)
  cover: Array<{ bg: string; fg: string }>
}

type DarkMode = Mode & { selected: { fill: string; text: string } }

export const colorTokens = {
  light: {
    body: '#eef3ee',
    card: '#fbfdfb',
    text: '#12302a',
    // 5.8:1 on the body (the old gray-6 `#868e96` was 2.96:1)
    muted: '#4a6358',
    // `#b95a26` and `#0a8aa0` are only 4.1:1 and 3.6:1 on the body
    emberText: '#8f441b',
    cyanText: '#0a6c82',
    mintText: '#0e7a54',
    // Today's light chips, unchanged: shades 1, 2 and 9 of the mint, cyan and ember palettes
    chip: { fill: '#c9f3e0', hover: '#9fe9c8', text: '#064530' },
    chipCyan: { fill: '#c0eff6', hover: '#94e5f0', text: '#074d5d' },
    chipEmber: { fill: '#f6dccb', hover: '#efc2a3', text: '#652f12' },
    topoLine: '#0e7a54',
    cover: [
      { bg: '#cfe5d8', fg: '#0e7a54' },
      { bg: '#cde3ea', fg: '#0a6c82' },
      { bg: '#f0dccb', fg: '#b95a26' },
      { bg: '#d9e9dc', fg: '#28664a' }
    ]
  } satisfies Mode,
  dark: {
    body: '#18211d',
    card: '#212c26',
    text: '#e6ede6',
    muted: '#9bb0a3',
    emberText: '#e0814f',
    cyanText: '#40d4e7',
    mintText: '#49e9a6',
    // Lighter than the card (1.8:1) so the chip shape shows; the text stays above 7:1
    chip: { fill: '#2f5a45', hover: '#386b53', text: '#e6f5ec' },
    chipCyan: { fill: '#24556a', hover: '#2c6580', text: '#e0f8fb' },
    chipEmber: { fill: '#6b3f28', hover: '#7d4b31', text: '#fdf0e7' },
    topoLine: '#49e9a6',
    cover: [
      { bg: '#27402f', fg: '#49e9a6' },
      { bg: '#25394a', fg: '#40d4e7' },
      { bg: '#45332a', fg: '#e0966f' },
      { bg: '#2c4033', fg: '#a9c7a1' }
    ],
    // A chosen filter: solid mint with dark ink
    selected: { fill: '#49e9a6', text: '#04231a' }
  } satisfies DarkMode
}
