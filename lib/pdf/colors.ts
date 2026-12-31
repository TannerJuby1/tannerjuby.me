// The PDF palette. The green `#4a5e53` is the owner's own pick (a slate green
// like the header's); it is not a site token. It is used for the titles and
// for the muted text alike: the muted text used to be the site's `#4a6358`,
// which is within 1.07:1 of it, so one colour replaces the two. The ember is
// the middle shade of the ember palette in `lib/theme/theme.ts` (which imports
// Mantine, so it is repeated here); the body is a plain near-black.
// Contrast on white: body 17.4:1, green 6.96:1, ember 4.6:1 (all text is at
// least 4.5:1); the green against the body text is 2.50:1.
const green = '#4a5e53'

export const pdfColors = {
  // near-black: body text, recipe lines, contents entries
  body: '#1a1a1a',
  // green: book and recipe titles, divider names, contents groups, page
  // numbers, the header's book title
  title: green,
  // the same green: "From", facts, cover subtitle and date, "N recipes"
  muted: green,
  // page border, header section label, "Ingredients" and "Instructions"
  ember: '#b95a26',
  // the thin inner rule on the cover and the small rules under titles
  rule: green
}
