import type { Ingredient, RecipeLine } from '../notion/types.ts'

// Yield choices offered on a recipe page.
export const scaleFactors = [1, 1.5, 2, 3] as const

export interface DescribedLine {
  // "1 ½", "2–3", or "" for lines that do not scale ("to taste").
  quantity: string
  // "cups", "tbsp", "large"; empty for plain counts and weight-only lines.
  unit: string
  // "226 g"; empty when the line has no weight.
  grams: string
  // "butter", "coarse salt", "eggs": variant first, pluralised for counts.
  name: string
  note: string
}

const fractions: Array<[value: number, glyph: string]> = [
  [0, ''],
  [1 / 8, '⅛'],
  [1 / 4, '¼'],
  [1 / 3, '⅓'],
  [3 / 8, '⅜'],
  [1 / 2, '½'],
  [5 / 8, '⅝'],
  [2 / 3, '⅔'],
  [3 / 4, '¾'],
  [7 / 8, '⅞'],
  [1, '']
]

const tolerance = 0.02

// "1 ½" when the value is a clean kitchen fraction, otherwise one decimal.
// `exact` says whether it was clean, which unit conversion relies on.
interface FormattedNumber {
  text: string
  exact: boolean
}

function formatNumber(value: number): FormattedNumber {
  const whole = Math.floor(value + tolerance)
  const remainder = value - whole
  const [fractionValue, glyph] = fractions.reduce((best, candidate) =>
    Math.abs(candidate[0] - remainder) < Math.abs(best[0] - remainder)
      ? candidate
      : best
  )

  if (Math.abs(fractionValue - remainder) <= tolerance) {
    const carried = fractionValue === 1 ? whole + 1 : whole
    const text = [
      carried > 0 || !glyph ? String(carried) : '',
      fractionValue === 1 ? '' : glyph
    ]
      .filter(Boolean)
      .join(' ')
    return { text: text || '0', exact: true }
  }

  return { text: String(Math.round(value * 10) / 10), exact: false }
}

export function formatQuantity(value: number, max?: number): string {
  const low = formatNumber(value).text
  return max === undefined ? low : `${low}–${formatNumber(max).text}`
}

const grams = (value: number) =>
  `${Math.round(value).toLocaleString('en-US')} g`

const pluralEntries = {
  cup: 'cups',
  clove: 'cloves',
  can: 'cans',
  jar: 'jars',
  pinch: 'pinches',
  dash: 'dashes',
  stick: 'sticks',
  package: 'packages',
  slice: 'slices',
  sheet: 'sheets',
  sprig: 'sprigs',
  stalk: 'stalks',
  head: 'heads',
  bunch: 'bunches',
  piece: 'pieces',
  ear: 'ears',
  handful: 'handfuls'
}

const plurals = new Map<string, string>(Object.entries(pluralEntries))

const unitLabel = (unit: string, value: number) =>
  value > 1.001 ? (plurals.get(unit) ?? unit) : unit

// Sizes read as part of the item ("2 large eggs"), so the item takes the plural.
const sizeWords = new Set(['large', 'medium', 'small'])

interface ConvertedUnit {
  value: number
  max?: number
  unit?: string
}

// Up-converts when scaling so 16 tbsp reads as 1 cup, but only into a clean
// fraction: 9 tbsp stays 9 tbsp.
// Halves and quarters are what people measure; thirds only read well in cups.
function isEasyToMeasure(value: number): boolean {
  const remainder = value - Math.floor(value + tolerance)
  return [0, 0.25, 0.5, 0.75, 1].some(
    (glyph) => Math.abs(glyph - remainder) <= tolerance
  )
}

function convertUnit(
  value: number,
  max: number | undefined,
  unit: string | undefined
): ConvertedUnit {
  const attempts: Array<
    [from: string, to: string, divisor: number, minimum: number]
  > = [
    ['tsp', 'tbsp', 3, 3],
    ['tbsp', 'cup', 16, 4]
  ]

  for (const [from, to, divisor, minimum] of attempts) {
    if (unit !== from || value < minimum) continue
    const converted = value / divisor
    const convertedMax = max === undefined ? undefined : max / divisor
    const clean =
      isEasyToMeasure(converted) &&
      (convertedMax === undefined || isEasyToMeasure(convertedMax))
    if (clean) return { value: converted, max: convertedMax, unit: to }
  }

  return { value, max, unit }
}

const properNouns = new Set([
  'Greek',
  'Worcestershire',
  'Tajín',
  'French-fried',
  'Chinese',
  'BBQ',
  'Pecorino',
  'Cotija',
  'Golden',
  'Italian'
])

// "Butter" reads as "butter" mid-sentence; "Greek yogurt" keeps its capital.
function lowerFirst(name: string): string {
  const [first = ''] = name.split(' ')
  return properNouns.has(first)
    ? name
    : name.charAt(0).toLowerCase() + name.slice(1)
}

const irregularPluralEntries = {
  tomato: 'tomatoes',
  potato: 'potatoes',
  leaf: 'leaves',
  loaf: 'loaves'
}

const irregularPlurals = new Map<string, string>(
  Object.entries(irregularPluralEntries)
)

function pluralize(name: string): string {
  const words = name.split(' ')
  const last = words.at(-1) ?? ''
  if (last.endsWith('s') || last.endsWith('ss')) return name
  const plural =
    irregularPlurals.get(last) ??
    (last.endsWith('y') && !/[aeiou]y$/.test(last)
      ? `${last.slice(0, -1)}ies`
      : `${last}s`)
  return [...words.slice(0, -1), plural].join(' ')
}

export type LineIngredient = Pick<Ingredient, 'name'>

export function describeLine(
  line: RecipeLine,
  ingredient: LineIngredient,
  factor: number
): DescribedLine {
  const base = lowerFirst(ingredient.name)
  const withVariant = line.variant ? `${line.variant} ${base}` : base
  const note = line.note

  if (!line.scales) {
    return { quantity: '', unit: '', grams: '', name: withVariant, note }
  }

  // Scales by weight only: show the original measure at 1x, grams otherwise.
  if (line.quantity === undefined) {
    if (line.grams === undefined)
      return { quantity: '', unit: '', grams: '', name: withVariant, note }
    const weight = grams(line.grams * factor)
    return factor === 1 && line.measure
      ? {
          quantity: '',
          unit: line.measure,
          grams: weight,
          name: withVariant,
          note
        }
      : { quantity: '', unit: '', grams: weight, name: withVariant, note }
  }

  let value = line.quantity * factor
  let max =
    line.quantityMax === undefined ? undefined : line.quantityMax * factor
  let unit = line.unit
  if (factor !== 1) ({ value, max, unit } = convertUnit(value, max, unit))

  const top = max ?? value
  const countable = unit === undefined || sizeWords.has(unit)
  const name = countable && top > 1.001 ? pluralize(withVariant) : withVariant
  const weight =
    line.grams === undefined
      ? ''
      : line.gramsMax === undefined
        ? grams(line.grams * factor)
        : `${Math.round(line.grams * factor).toLocaleString('en-US')}–${grams(line.gramsMax * factor)}`

  return {
    quantity: formatQuantity(value, max),
    unit: unit ? unitLabel(unit, top) : '',
    grams: weight,
    name,
    note
  }
}

// The default text form: "1 cup (226 g) butter", "2 large eggs (100 g)",
// "3 jalapeños (42 g)", "200 g flour".
export function lineText(parts: DescribedLine): string {
  const { quantity, unit, grams: weight, name } = parts
  const measured = unit && !sizeWords.has(unit)
  const inParens = weight ? ` (${weight})` : ''

  if (!quantity && !unit) return weight ? `${weight} ${name}` : name
  if (!quantity) return `${unit}${inParens} ${name}`
  if (measured) return `${quantity} ${unit}${inParens} ${name}`
  return `${quantity}${unit ? ` ${unit}` : ''} ${name}${inParens}`
}
