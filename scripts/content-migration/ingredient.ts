// One-off migration helper: turns an ingredient line written as free text into
// the structured fields of the Notion Ingredients database. It is not used at
// runtime; the site scales stored numbers. Delete this folder after cutover.

export interface ParsedIngredient {
  raw: string
  item: string
  quantity?: number
  quantityMax?: number
  unit?: string
  grams?: number
  gramsMax?: number
  note?: string
  scales: boolean
  // An option offered instead of the previous line (written as "... OR ...").
  alternative?: boolean
  // Why a human should look at this line (it is still migrated best-effort).
  review?: string
}

// Canonical values of the Unit select in Notion.
const unitAliasEntries = {
  cup: 'cup',
  cups: 'cup',
  c: 'cup',
  tbsp: 'tbsp',
  tablespoon: 'tbsp',
  tablespoons: 'tbsp',
  tbs: 'tbsp',
  tsp: 'tsp',
  teaspoon: 'tsp',
  teaspoons: 'tsp',
  oz: 'oz',
  ounce: 'oz',
  ounces: 'oz',
  lb: 'lb',
  lbs: 'lb',
  pound: 'lb',
  pounds: 'lb',
  g: 'g',
  gram: 'g',
  grams: 'g',
  kg: 'kg',
  ml: 'ml',
  l: 'l',
  liter: 'l',
  liters: 'l',
  clove: 'clove',
  cloves: 'clove',
  can: 'can',
  cans: 'can',
  pinch: 'pinch',
  pinches: 'pinch',
  dash: 'dash',
  dashes: 'dash',
  stick: 'stick',
  sticks: 'stick',
  package: 'package',
  packages: 'package',
  pkg: 'package',
  pkgs: 'package',
  slice: 'slice',
  slices: 'slice',
  sprig: 'sprig',
  sprigs: 'sprig',
  stalk: 'stalk',
  stalks: 'stalk',
  head: 'head',
  heads: 'head',
  bunch: 'bunch',
  bunches: 'bunch',
  piece: 'piece',
  pieces: 'piece',
  large: 'large',
  medium: 'medium',
  small: 'small'
}

const unitAliases = new Map<string, string>(Object.entries(unitAliasEntries))

const unicodeFractions = {
  '½': ' 1/2',
  '⅓': ' 1/3',
  '⅔': ' 2/3',
  '¼': ' 1/4',
  '¾': ' 3/4',
  '⅛': ' 1/8',
  '⅜': ' 3/8',
  '⅝': ' 5/8',
  '⅞': ' 7/8'
}

const NUMBER = String.raw`\d+\s+\d+\/\d+|\d+\/\d+|\d*\.\d+|\d[\d,]*`
const quantityStart = new RegExp(
  String.raw`^(${NUMBER})(?:\s*-\s*(${NUMBER}))?(?![\d/])`
)
const plusPart = new RegExp(
  String.raw`^\s*(?:plus|and)\s+(${NUMBER})\s*([A-Za-z]+)?`,
  'i'
)
const gramsParen = new RegExp(
  String.raw`^(?:approx\.?|about|approximately|~)?\s*(${NUMBER})(?:\s*-\s*(${NUMBER}))?\s*(?:g|grams?)\b\s*,?\s*(.*)$`,
  'i'
)

export function toNumber(text: string): number {
  const clean = text.replaceAll(',', '').trim()
  const mixed = /^(\d+)\s+(\d+)\/(\d+)$/.exec(clean)
  if (mixed)
    return round(Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]))
  const fraction = /^(\d+)\/(\d+)$/.exec(clean)
  if (fraction) return round(Number(fraction[1]) / Number(fraction[2]))
  return Number(clean)
}

const round = (value: number) => Math.round(value * 10_000) / 10_000

function clean(line: string): string {
  let text = line
    .replaceAll(/\*\*|__/g, '')
    .replaceAll(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replaceAll(/<[^>]+>/g, '')
    .replaceAll(/[–—]/g, '-')
    .replaceAll(/\s+/g, ' ')
    .trim()
  for (const [char, replacement] of Object.entries(unicodeFractions)) {
    text = text.replaceAll(char, replacement)
  }
  // "1½" -> "1 1/2" already handled by the space in the replacement.
  return text.trim()
}

export function parseIngredient(rawLine: string): ParsedIngredient {
  const raw = rawLine.trim()
  let text = clean(raw)
  const notes: string[] = []
  let grams: number | undefined
  let gramsMax: number | undefined
  const reviews: string[] = []

  // Parentheticals carry grams ("(113 grams)") or remarks ("(optional)").
  text = text.replaceAll(/\(([^()]*)\)/g, (_, inner: string) => {
    const match = gramsParen.exec(inner.trim())
    if (match && grams === undefined) {
      grams = toNumber(match[1]!)
      if (match[2]) gramsMax = toNumber(match[2])
      if (match[3]?.trim()) notes.push(match[3].trim())
    } else if (inner.trim()) {
      notes.push(inner.trim())
    }
    return ' '
  })
  text = text.replaceAll(/\s+/g, ' ').replaceAll(/\s+,/g, ',').trim()

  text = text.replace(/^(?:about|approx\.?|approximately|~)\s+/i, '')

  // "Heaping 1/2 cup": the qualifier is kept as a note.
  const qualifier = /^(heaping|scant|rounded|level|generous)\s+(?=\d)/i.exec(
    text
  )
  if (qualifier) {
    notes.push(qualifier[1]!.toLowerCase())
    text = text.slice(qualifier[0].length)
  }

  // "Zest of 1 large lemon" / "Juice of 1/2 lemon": the quantity is inside the text.
  const partOf = /^(zest|juice)\s+of\s+(?=\d)/i.exec(text)
  if (partOf) {
    notes.push(partOf[1]!.toLowerCase())
    text = text.slice(partOf[0].length)
  }

  let quantity: number | undefined
  let quantityMax: number | undefined
  let unit: string | undefined
  let rest = text
  let compound = false

  const q = quantityStart.exec(rest)
  if (q) {
    quantity = toNumber(q[1]!)
    if (q[2]) quantityMax = toNumber(q[2])
    rest = rest.slice(q[0].length).trim()

    const word = /^([A-Za-z]+)\.?/.exec(rest)
    const canonical = word ? unitAliases.get(word[1]!.toLowerCase()) : undefined
    if (canonical) {
      unit = canonical
      rest = rest.slice(word![0].length).trim()
    }

    // "1/2 stick or 4 tbsp butter": an equivalent measure, kept as a note.
    const equivalent = new RegExp(
      String.raw`^or\s+(${NUMBER})\s*([A-Za-z]+)\.?\s+`,
      'i'
    ).exec(rest)
    if (equivalent && unitAliases.get(equivalent[2]!.toLowerCase())) {
      notes.push(`or ${equivalent[1]} ${equivalent[2]}`)
      rest = rest.slice(equivalent[0].length).trim()
    }

    // "3/4 cup plus 1 tsp (93 grams) flour": one measure cannot scale two units,
    // so with grams the line scales by weight and keeps the measure as a note.
    const plus = plusPart.exec(rest)
    if (plus) {
      const measure = text.slice(0, text.length - rest.length) + plus[0]
      rest = rest.slice(plus[0].length).trim()
      if (grams !== undefined) {
        compound = true
        notes.push(measure.replaceAll(/\s+/g, ' ').trim())
        quantity = undefined
        quantityMax = undefined
        unit = undefined
      } else {
        notes.push(`plus ${plus[1]}${plus[2] ? ` ${plus[2]}` : ''}`)
        reviews.push(
          'compound quantity ("plus") without grams: decide how it should scale'
        )
      }
    }
  }

  // "2 cans, 28 oz each, pork and beans": a comma right after the unit means the
  // quantity phrase is complete and the item is the last segment.
  const afterUnitComma = quantity !== undefined && rest.startsWith(',')
  const segments = rest
    .replace(/^,\s*/, '')
    .split(/\s*,\s*/)
    .filter(Boolean)
  let item = segments[0] ?? ''
  if (segments.length > 1) {
    if (afterUnitComma) {
      item = segments.at(-1)!
      notes.push(...segments.slice(0, -1))
    } else {
      notes.push(...segments.slice(1))
    }
  }

  const scales = quantity !== undefined || compound
  if (
    !scales &&
    /\d/.test(text) &&
    !/to taste|as needed|as desired/i.test(text)
  ) {
    reviews.push('has a number but no leading quantity')
  }

  return {
    raw,
    item: item.replace(/^of\s+/i, '').trim(),
    quantity,
    quantityMax,
    unit,
    grams,
    gramsMax,
    note: notes.length ? notes.join('; ') : undefined,
    scales,
    review: reviews.length ? reviews.join('; ') : undefined
  }
}

// "1 cup yogurt OR 1 cup ricotta": each option becomes its own line, the later
// ones marked as alternatives. Only the capitalised OR counts: lowercase "or"
// appears inside names ("coffee or espresso") and equivalent measures.
export function parseIngredientLine(rawLine: string): ParsedIngredient[] {
  const options = rawLine.split(/\s+OR\s+/).filter((part) => part.trim())
  if (options.length < 2) return [parseIngredient(rawLine)]

  return options.map((option, index) => ({
    ...parseIngredient(option),
    raw: rawLine.trim(),
    alternative: index > 0 || undefined
  }))
}
