import { type ParsedIngredient, expandIngredientLine } from './ingredient.ts'

export interface MigratedIngredient extends ParsedIngredient {
  order: number
  group: string
}

export interface MigratedRecipe {
  legacyId: string
  name: string
  overview: string
  tags: string[]
  sourceUrl?: string
  body: string
  ingredients: MigratedIngredient[]
  review: string[]
}

const headingPattern = /^(#{1,6})\s+(.*?)\s*$/

const idFromUrl = (url: string) => /([0-9a-f]{32})/.exec(url)?.[1] ?? url

// Input is what the Notion connector's `fetch` returns for a page.
export function parseRecipePage(fetchText: string): MigratedRecipe {
  const propertiesJson = /<properties>\s*([\s\S]*?)\s*<\/properties>/.exec(
    fetchText
  )?.[1]
  const content =
    /<content>\n?([\s\S]*?)\n?<\/content>/.exec(fetchText)?.[1] ?? ''
  const properties = JSON.parse(propertiesJson ?? '{}') as {
    Name?: string
    Overview?: string
    Tags?: string[]
    url?: string
  }

  const review: string[] = []
  const stack: Array<{ level: number; text: string }> = []
  const body: string[] = []
  const found: Array<
    Omit<MigratedIngredient, 'order' | 'group'> & {
      section: string
      sub: string
    }
  > = []

  let inIngredients = false
  let ingredientsLevel = 0
  let section = ''
  let sub = ''
  let sections = 0

  for (const line of content.split('\n')) {
    const heading = headingPattern.exec(line)

    if (heading) {
      const level = heading[1]!.length
      const text = heading[2]!

      if (inIngredients && level > ingredientsLevel) {
        sub = text
        continue
      }
      inIngredients = false

      while (stack.length && stack.at(-1)!.level >= level) stack.pop()

      if (/^ingredients?:?$/i.test(text)) {
        inIngredients = true
        ingredientsLevel = level
        section = stack.at(-1)?.text ?? ''
        sub = ''
        sections++
        continue
      }

      stack.push({ level, text })
      body.push(line)
      continue
    }

    if (inIngredients) {
      const bullet = /^[-*]\s+(.*\S)\s*$/.exec(line)
      if (bullet) {
        for (const parsed of expandIngredientLine(bullet[1]!)) {
          found.push({ ...parsed, section, sub })
        }
      } else if (line.trim()) {
        body.push(line)
        review.push(
          `unexpected content inside an Ingredients section, kept in the body: ${line.trim().slice(0, 60)}`
        )
      }
      continue
    }

    body.push(line)
  }

  const ingredients = found.map(
    ({ section: s, sub: u, ...rest }, index): MigratedIngredient => ({
      ...rest,
      order: index + 1,
      group: sections > 1 ? [s, u].filter(Boolean).join(' · ') : u
    })
  )

  for (const ingredient of ingredients) {
    if (ingredient.review)
      review.push(`${ingredient.raw.slice(0, 70)} -> ${ingredient.review}`)
  }

  let text = body.join('\n')

  // "Inspiration:" followed by a bookmark becomes the Source URL property.
  let sourceUrl: string | undefined
  text = text.replace(
    /(?:<i>)?Inspiration:?(?:<\/i>)?\s*\n+\s*<bookmark source="([^"]+)"\s*\/>\s*\n?/i,
    (_, url: string) => {
      sourceUrl = url
      return ''
    }
  )

  text = text
    .replaceAll(/^(?:<p \/>\s*\n)+/g, '')
    .replaceAll(/\n{3,}/g, '\n\n')
    .trim()

  if (/<file source=/.test(text))
    review.push('has a file attachment (not migrated automatically)')
  const images = (text.match(/<image source=/g) ?? []).length
  if (images)
    review.push(`${images} image(s) kept as references: verify they display`)
  if (ingredients.length === 0) review.push('no ingredients found')

  return {
    legacyId: idFromUrl(properties.url ?? ''),
    name: (properties.Name ?? '').trim(),
    overview: properties.Overview ?? '',
    tags: Array.isArray(properties.Tags) ? properties.Tags : [],
    sourceUrl,
    body: text,
    ingredients,
    review
  }
}
