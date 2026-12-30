import type { RecipeLine } from '../notion/types.ts'
import type { LineSection } from './ingredients.ts'
import { describeLine, formatQuantity, type DescribedLine } from './scale.ts'

// What the browser gets per ingredient line: only what scaling and display
// need. No ids.
export interface ScalableLine {
  // the ingredient's name ("Butter")
  name: string
  quantity?: number
  quantityMax?: number
  unit?: string
  grams?: number
  gramsMax?: number
  measure?: string
  variant: string
  note: string
  scales: boolean
  alternative: boolean
}

export interface ScalableSection {
  group: string
  lines: ScalableLine[]
}

export interface DisplayLine extends DescribedLine {
  alternative: boolean
  // false for "to taste" lines: never accented, never changed
  scaled: boolean
  // the amount ("2 large", "1 cup"): what the UI accents; "" if none
  lead: string
  // the rest of the line, note included ("(452 g) butter, softened")
  rest: string
  // lead and rest as one string
  text: string
}

export interface DisplaySection {
  group: string
  lines: DisplayLine[]
}

const sizeWords = new Set(['large', 'medium', 'small'])

// Splits what `lineText` writes into the amount and the rest, so the amount can
// carry the accent. Same shapes as `lineText`.
function splitLine(parts: DescribedLine) {
  const { quantity, unit, grams: weight, name } = parts
  const inParens = weight ? `(${weight}) ` : ''

  if (!quantity && !unit) {
    return weight ? { lead: weight, rest: name } : { lead: '', rest: name }
  }
  if (!quantity) return { lead: unit, rest: `${inParens}${name}` }
  if (unit && !sizeWords.has(unit)) {
    return { lead: `${quantity} ${unit}`, rest: `${inParens}${name}` }
  }

  return {
    lead: unit ? `${quantity} ${unit}` : quantity,
    rest: weight ? `${name} (${weight})` : name
  }
}

// The copy that goes to the browser: scaling fields and the ingredient name,
// never an id.
export function toScalableSections(sections: LineSection[]): ScalableSection[] {
  return sections.map(({ group, lines }) => ({
    group,
    lines: lines.map(({ line, ingredient }) => ({
      name: ingredient.name,
      quantity: line.quantity,
      quantityMax: line.quantityMax,
      unit: line.unit,
      grams: line.grams,
      gramsMax: line.gramsMax,
      measure: line.measure,
      variant: line.variant,
      note: line.note,
      scales: line.scales,
      alternative: line.alternative
    }))
  }))
}

// The migration left `;` where the old pages had commas ("peeled; mashed").
function tidyNote(note: string): string {
  return note
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ')
}

export function renderLine(line: ScalableLine, factor: number): DisplayLine {
  // describeLine reads the stored line type; the ids it never looks at are blank.
  const stored: RecipeLine = {
    id: '',
    recipeId: '',
    ingredientId: '',
    group: '',
    order: 0,
    raw: '',
    ...line
  }
  const described = describeLine(stored, { name: line.name }, factor)
  const { lead, rest } = splitLine(described)
  const note = tidyNote(described.note)
  const restWithNote = note ? `${rest}, ${note}` : rest

  return {
    ...described,
    note,
    alternative: line.alternative,
    scaled: line.scales,
    lead,
    rest: restWithNote,
    text: [lead, restWithNote].filter(Boolean).join(' ')
  }
}

export function describeSection(
  section: ScalableSection,
  factor: number
): DisplaySection {
  return {
    group: section.group,
    lines: section.lines.map((line) => renderLine(line, factor))
  }
}

export function scaledServings(servings: number, factor: number): string {
  return formatQuantity(servings * factor)
}

export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60

  if (hours === 0) return `${rest} min`

  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}
