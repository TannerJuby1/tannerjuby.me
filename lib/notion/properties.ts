import type { PageObjectResponse } from '@notionhq/client'

import type {
  Ingredient,
  NotionImage,
  PortfolioItem,
  Recipe,
  RecipeLine,
  ResumeEntry,
  SiteSettings,
  SkillGroup
} from './types.ts'
import { getPageSlug } from './slug.ts'

type Property = PageObjectResponse['properties'][string] | undefined

type PlainRichText = Array<{ plain_text: string }>

const joinText = (items: PlainRichText | undefined) =>
  (items ?? []).map((item) => item.plain_text).join('')

// A missing property or one of a different type reads as empty, so renaming or
// retyping a column in Notion degrades a field instead of failing the build.
export function text(property: Property): string {
  if (property?.type === 'title') return joinText(property.title).trim()
  if (property?.type === 'rich_text') return joinText(property.rich_text).trim()
  return ''
}

export function tags(property: Property): string[] {
  if (property?.type === 'multi_select') {
    return property.multi_select.map((option) => option.name)
  }
  return []
}

export function url(property: Property): string | undefined {
  if (property?.type === 'url') return property.url ?? undefined
  if (property?.type === 'email') return property.email ?? undefined
  return undefined
}

export function checkbox(property: Property): boolean | undefined {
  return property?.type === 'checkbox' ? property.checkbox : undefined
}

export function files(property: Property): NotionImage[] {
  if (property?.type !== 'files') return []

  return property.files.map((file) =>
    file.type === 'external'
      ? { name: file.name, url: file.external.url, isExternal: true }
      : {
          name: file.name,
          url: file.file.url,
          expiresAt: file.file.expiry_time,
          isExternal: false
        }
  )
}

// A page counts as published unless the database has a `Published` checkbox
// and it is unchecked. Databases without the property keep every page visible.
export function select(property: Property): string | undefined {
  return property?.type === 'select'
    ? (property.select?.name ?? undefined)
    : undefined
}

export function number(property: Property): number | undefined {
  return property?.type === 'number'
    ? (property.number ?? undefined)
    : undefined
}

export function relationIds(property: Property): string[] {
  return property?.type === 'relation'
    ? property.relation.map((item) => item.id)
    : []
}

export function phone(property: Property): string | undefined {
  return property?.type === 'phone_number'
    ? (property.phone_number ?? undefined)
    : undefined
}

export function date(property: Property): string | undefined {
  return property?.type === 'date'
    ? (property.date?.start ?? undefined)
    : undefined
}

// Ordering key: the `Date added` property, else when the page was created.
const dateAdded = (page: PageObjectResponse) =>
  (date(page.properties['Date added']) ?? page.created_time).slice(0, 10)

export function isPublished(page: PageObjectResponse): boolean {
  return checkbox(page.properties.Published) !== false
}

// The `Cover image` Files column on a recipe or project: the picture the owner
// uploads into the row (the connector cannot set a Notion-hosted page cover).
export const coverImageProperty = 'Cover image'

// The first Notion-hosted file of a Files property; a linked (external) file is
// someone else's server and is never served.
export function firstHostedFileUrl(property: Property): string | undefined {
  if (property?.type !== 'files') return undefined

  for (const file of property.files) {
    if (file.type === 'file') return file.file.url
  }
  return undefined
}

// Only a Notion-hosted cover can be served (the cover route refuses external
// ones), so only that counts: the `Cover image` column first, then the page
// cover. The signed URL itself is dropped here.
const hasNotionCover = (page: PageObjectResponse) =>
  firstHostedFileUrl(page.properties[coverImageProperty]) !== undefined ||
  page.cover?.type === 'file'

const pageIcon = (page: PageObjectResponse) =>
  page.icon?.type === 'emoji' ? page.icon.emoji : undefined

export function mapRecipe(page: PageObjectResponse): Recipe {
  const title = text(page.properties.Name)

  return {
    id: page.id,
    title,
    slug: getPageSlug(title, text(page.properties.Slug)),
    overview: text(page.properties.Overview),
    types: tags(page.properties.Type),
    tags: tags(page.properties.Tags),
    servings: number(page.properties.Servings),
    yield: text(page.properties.Yield),
    totalMinutes: number(page.properties['Total time (min)']),
    sourceUrl: url(page.properties['Source URL']),
    originalAuthor: select(page.properties['Original Author']) ?? '',
    hasCover: hasNotionCover(page),
    icon: pageIcon(page),
    featured: checkbox(page.properties.Featured) ?? false,
    dateAdded: dateAdded(page),
    lastEditedTime: page.last_edited_time
  }
}

export function mapPortfolioItem(page: PageObjectResponse): PortfolioItem {
  const title = text(page.properties.Name)

  return {
    id: page.id,
    title,
    slug: getPageSlug(title, text(page.properties.Slug)),
    types: tags(page.properties.Type),
    tags: tags(page.properties.Tags),
    timeline: text(page.properties.Timeline),
    project: text(page.properties.Project),
    projectUrl: url(page.properties['Project URL']),
    summary: text(page.properties.Summary),
    hasCover: hasNotionCover(page),
    featured: checkbox(page.properties.Featured) ?? false,
    dateAdded: dateAdded(page),
    lastEditedTime: page.last_edited_time
  }
}

export function mapSiteSettings(page: PageObjectResponse): SiteSettings {
  const { properties } = page

  return {
    id: page.id,
    headline: text(properties.Headline),
    subheadline: text(properties.Subheadline),
    location: text(properties.Location),
    currently: text(properties.Currently),
    email: url(properties.Email) || undefined,
    github: url(properties.GitHub),
    linkedin: url(properties.LinkedIn),
    openToWork: checkbox(properties['Open to work']) ?? false,
    title: text(properties.Title),
    summary: text(properties.Summary),
    phone: phone(properties.Phone),
    resumePdf: url(properties['Resume PDF']),
    avatar: files(properties.Avatar)[0],
    heroImages: files(properties['Hero Images'])
  }
}

export function mapIngredient(page: PageObjectResponse): Ingredient {
  const { properties } = page

  return {
    id: page.id,
    name: text(properties.Name),
    category: select(properties.Category) ?? 'Other',
    aliases: text(properties.Aliases)
      .split(';')
      .map((alias) => alias.trim())
      .filter(Boolean),
    parentId: relationIds(properties['Type of'])[0]
  }
}

export function mapRecipeLine(page: PageObjectResponse): RecipeLine {
  const { properties } = page

  return {
    id: page.id,
    recipeId: relationIds(properties.Recipe)[0] ?? '',
    ingredientId: relationIds(properties.Ingredient)[0] ?? '',
    group: text(properties.Group),
    order: number(properties.Order) ?? Number.MAX_SAFE_INTEGER,
    quantity: number(properties.Quantity),
    quantityMax: number(properties['Quantity max']),
    unit: select(properties.Unit),
    grams: number(properties.Grams),
    gramsMax: number(properties['Grams max']),
    measure: text(properties.Measure) || undefined,
    variant: text(properties.Variant),
    note: text(properties.Note),
    scales: checkbox(properties.Scales) ?? false,
    alternative: checkbox(properties.Alternative) ?? false,
    raw: text(properties.Raw)
  }
}

export function mapResumeEntry(page: PageObjectResponse): ResumeEntry {
  const { properties } = page

  return {
    id: page.id,
    kind: select(properties.Kind) === 'Education' ? 'Education' : 'Work',
    role: text(properties.Role),
    company: text(properties.Company),
    location: text(properties.Location),
    start: date(properties.Start),
    end: date(properties.End),
    roleNote: text(properties['Role note']),
    linkToPortfolio: checkbox(properties['Link to portfolio']) ?? false,
    order: number(properties.Order) ?? Number.MAX_SAFE_INTEGER
  }
}

export function mapSkillGroup(page: PageObjectResponse): SkillGroup {
  const { properties } = page

  return {
    id: page.id,
    group: text(properties.Group),
    items: text(properties.Items)
      .split(';')
      .map((item) => item.trim())
      .filter(Boolean),
    order: number(properties.Order) ?? Number.MAX_SAFE_INTEGER
  }
}
