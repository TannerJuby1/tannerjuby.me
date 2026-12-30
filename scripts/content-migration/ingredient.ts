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
  // For lines that scale by weight: the original measure ("3/4 cup plus 1 tbsp").
  measure?: string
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
  ear: 'ear',
  ears: 'ear',
  handful: 'handful',
  handfuls: 'handful',
  sheet: 'sheet',
  sheets: 'sheet',
  jar: 'jar',
  jars: 'jar',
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
  let measureText: string | undefined

  const q = quantityStart.exec(rest)
  if (q) {
    quantity = toNumber(q[1]!)
    if (q[2]) quantityMax = toNumber(q[2])
    rest = rest.slice(q[0].length).trim()

    const fluid = /^fl\.?\s*oz\.?\b/i.exec(rest)
    const word = /^([A-Za-z]+)\.?/.exec(rest)
    const canonical = fluid
      ? 'fl oz'
      : word
        ? unitAliases.get(word[1]!.toLowerCase())
        : undefined
    if (canonical) {
      unit = canonical
      rest = rest.slice((fluid ?? word)![0].length).trim()
    }

    // "1/2 stick or 4 tbsp butter": an equivalent measure, kept as a note.
    const equivalent = new RegExp(
      String.raw`^(or|/)\s*(${NUMBER})\s*([A-Za-z]+)\.?\s+`,
      'i'
    ).exec(rest)
    if (equivalent && unitAliases.get(equivalent[3]!.toLowerCase())) {
      notes.push(
        `${equivalent[1] === '/' ? 'also' : 'or'} ${equivalent[2]} ${equivalent[3]}`
      )
      rest = rest.slice(equivalent[0].length).trim()
    }

    // "3/4 cup plus 1 tsp (93 grams) flour": one measure cannot scale two units,
    // so with grams the line scales by weight and keeps the measure as a note.
    const plus = plusPart.exec(rest)
    if (plus) {
      const measure = text.slice(0, text.length - rest.length) + plus[0]
      rest = rest.slice(plus[0].length).trim()
      // "1/2 cup plus 2 tbsp to 3/4 cup": the upper end of a range
      const upTo = new RegExp(
        String.raw`^to\s+(?:${NUMBER})\s*[A-Za-z]*\s+`,
        'i'
      ).exec(rest)
      if (upTo) {
        notes.push(upTo[0].trim())
        rest = rest.slice(upTo[0].length).trim()
      }
      if (grams !== undefined) {
        compound = true
        measureText = measure.replaceAll(/\s+/g, ' ').trim()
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

  // The item is not always the first comma segment:
  //   "2 cans, 28 oz each, pork and beans"        -> item is the last/first real segment
  //   "1 can, 14.5 oz, diced tomatoes, undrained" -> measures and prep are notes
  //   "2 lb boneless, skinless chicken breasts"   -> leading adjectives join the noun
  const afterUnitComma = quantity !== undefined && rest.startsWith(',')
  let segments = rest
    .replace(/^,\s*/, '')
    .split(/\s*,\s*/)
    .filter(Boolean)

  const adjectives =
    /^(boneless|skinless|bone-in|skin-on|lean|extra-lean|thick-cut|thin-cut)$/i
  while (segments.length > 1 && adjectives.test(segments[0]!.trim())) {
    segments = [`${segments[0]} ${segments[1]}`, ...segments.slice(2)]
  }

  const isMeasure = (segment: string) => /^\d|^(each|total)\b/i.test(segment)
  const isPrep =
    /^(drained|undrained|rinsed|drained and rinsed|divided|optional|chopped|diced|sliced|minced|softened|melted|peeled|cooked|thawed|cubed|packed|raw|for serving|to taste|as needed|as desired)$/i
  let item = segments[0] ?? ''
  if (afterUnitComma) {
    const index = segments.findIndex((s) => !isMeasure(s) && !isPrep.test(s))
    const itemIndex = index >= 0 ? index : 0
    item = segments[itemIndex] ?? ''
    notes.push(...segments.filter((_, i) => i !== itemIndex))
  } else if (segments.length > 1) {
    notes.push(...segments.slice(1))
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
    measure: measureText,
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

// A handful of lines hold more than a rule can safely untangle. They are written
// out by hand so the migration stays deterministic and reviewable.
const overrides = new Map<string, Array<Omit<ParsedIngredient, 'raw'>>>([
  [
    '2 cups (312 grams) cornmeal OR 1 1/2 cups (234 grams) cornmeal plus 1/2 cup (60 grams) all-purpose flour',
    [
      { item: 'cornmeal', quantity: 2, unit: 'cup', grams: 312, scales: true },
      {
        item: 'cornmeal',
        quantity: 1.5,
        unit: 'cup',
        grams: 234,
        scales: true,
        alternative: true,
        note: 'combined with the flour below'
      },
      {
        item: 'all-purpose flour',
        quantity: 0.5,
        unit: 'cup',
        grams: 60,
        scales: true,
        alternative: true,
        note: 'combined with the cornmeal above'
      }
    ]
  ],
  [
    '1/2–1 cup (57–113 grams) shredded cheddar and scallions to taste, optional for savory biscuits',
    [
      {
        item: 'shredded cheddar',
        quantity: 0.5,
        quantityMax: 1,
        unit: 'cup',
        grams: 57,
        gramsMax: 113,
        scales: true,
        note: 'optional for savory biscuits'
      },
      {
        item: 'scallions',
        scales: false,
        note: 'to taste, optional for savory biscuits'
      }
    ]
  ],
  [
    '1 tbsp (14 grams) butter for cooking chicken, plus additional butter for vegetables as needed',
    [
      {
        item: 'butter',
        quantity: 1,
        unit: 'tbsp',
        grams: 14,
        scales: true,
        note: 'for cooking chicken'
      },
      {
        item: 'butter',
        scales: false,
        note: 'additional, for vegetables as needed'
      }
    ]
  ],
  [
    '4 cups (960 grams) beef broth or prepared beef bouillon',
    [
      {
        item: 'beef broth',
        quantity: 4,
        unit: 'cup',
        grams: 960,
        scales: true,
        note: 'or beef bouillon made with water'
      }
    ]
  ],
  [
    '3/4 lb (340 grams) spicy Italian chicken or pork sausage, ground',
    [
      {
        item: 'spicy Italian chicken sausage',
        quantity: 0.75,
        unit: 'lb',
        grams: 340,
        scales: true,
        note: 'ground'
      },
      {
        item: 'spicy Italian pork sausage',
        quantity: 0.75,
        unit: 'lb',
        scales: true,
        note: 'ground',
        alternative: true
      }
    ]
  ],
  [
    '1/4 cup (60 grams) dry white wine or stock',
    [
      {
        item: 'dry white wine',
        quantity: 0.25,
        unit: 'cup',
        grams: 60,
        scales: true
      },
      {
        item: 'chicken broth',
        quantity: 0.25,
        unit: 'cup',
        scales: true,
        alternative: true,
        note: 'or stock'
      }
    ]
  ],
  [
    '1 oz (28 grams) ranch dressing or dip seasoning',
    [
      {
        item: 'ranch seasoning mix',
        quantity: 1,
        unit: 'oz',
        grams: 28,
        scales: true,
        note: 'dressing or dip seasoning'
      }
    ]
  ],
  [
    '1.4 oz (40 grams) grated Pecorino Romano and Parmigiano, combined',
    [
      {
        item: 'pecorino romano',
        quantity: 1.4,
        unit: 'oz',
        grams: 40,
        scales: true,
        note: 'grated, combined with Parmigiano'
      }
    ]
  ],
  [
    'Ranch or blue cheese dressing, for serving',
    [
      { item: 'ranch dressing', scales: false, note: 'for serving' },
      {
        item: 'blue cheese dressing',
        scales: false,
        note: 'for serving',
        alternative: true
      }
    ]
  ]
])

// Left side of "A or B" borrows the noun of the right side only for these
// modifiers ("instant or active dry yeast" -> "instant yeast").
const sharedHeadModifiers = new Set(['instant', 'ranch'])

function splitAlternatives(line: ParsedIngredient): ParsedIngredient[] {
  const parts = line.item.split(/\s+or\s+/i)
  if (parts.length !== 2) return [line]
  let [left, right] = parts as [string, string]
  const lt = left.split(/\s+/)
  const rt = right.split(/\s+/)

  if (rt.length === 1 && lt.length >= 2)
    right = `${lt.slice(0, -1).join(' ')} ${right}`
  else if (
    lt.length === 1 &&
    rt.length >= 2 &&
    sharedHeadModifiers.has(lt[0]!.toLowerCase())
  ) {
    left = `${left} ${rt.at(-1)}`
  }

  // With a measured quantity the second option has its own weight, which the
  // line does not state. A line that scales by weight has no other amount, so
  // its alternative keeps the same grams to stay scalable.
  const second: ParsedIngredient = { ...line, item: right, alternative: true }
  if (!line.measure) {
    second.grams = undefined
    second.gramsMax = undefined
  }

  return [{ ...line, item: left }, second]
}

function splitCompounds(line: ParsedIngredient): ParsedIngredient[] {
  // "Kosher salt and black pepper, to taste": two ingredients, both to taste.
  const seasonings = /^(.*\bsalt)\s+and\s+(.*\bpepper)$/i.exec(line.item)
  if (seasonings && line.quantity === undefined) {
    return [
      { ...line, item: seasonings[1]! },
      { ...line, item: seasonings[2]! }
    ]
  }

  // "1 large egg plus 1 yolk": the yolk is a second ingredient.
  const plus = /^(.*?)\s+plus\s+(\d+)\s+(\w+)$/i.exec(line.item)
  if (plus) {
    const base = plus[1]!
    return [
      { ...line, item: base },
      {
        raw: line.raw,
        item: `${base.split(/\s+/).at(-1)} ${plus[3]}`,
        quantity: Number(plus[2]),
        scales: true
      }
    ]
  }

  return [line]
}

// The full line -> rows step used by the migration.
export function expandIngredientLine(rawLine: string): ParsedIngredient[] {
  const override = overrides.get(rawLine.trim())
  if (override) return override.map((row) => ({ ...row, raw: rawLine.trim() }))

  return parseIngredientLine(rawLine)
    .flatMap(splitCompounds)
    .flatMap(splitAlternatives)
}
