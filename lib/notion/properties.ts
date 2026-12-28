import type { PageObjectResponse } from '@notionhq/client'

import type {
  FeaturedItem,
  FeaturedKind,
  NotionImage,
  PortfolioItem,
  Recipe,
  SiteSettings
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

export function select(property: Property): string | undefined {
  return property?.type === 'select'
    ? (property.select?.name ?? undefined)
    : undefined
}

export function url(property: Property): string | undefined {
  if (property?.type === 'url') return property.url ?? undefined
  if (property?.type === 'email') return property.email ?? undefined
  return undefined
}

export function checkbox(property: Property): boolean | undefined {
  return property?.type === 'checkbox' ? property.checkbox : undefined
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
export function isPublished(page: PageObjectResponse): boolean {
  return checkbox(page.properties.Published) !== false
}

const pageCoverUrl = (page: PageObjectResponse) =>
  page.cover?.type === 'external'
    ? page.cover.external.url
    : page.cover?.type === 'file'
      ? page.cover.file.url
      : undefined

const pageIcon = (page: PageObjectResponse) =>
  page.icon?.type === 'emoji' ? page.icon.emoji : undefined

export function mapRecipe(page: PageObjectResponse): Recipe {
  const title = text(page.properties.Name)

  return {
    id: page.id,
    title,
    slug: getPageSlug(title, text(page.properties.Slug)),
    overview: text(page.properties.Overview),
    tags: tags(page.properties.Tags),
    coverUrl: pageCoverUrl(page),
    icon: pageIcon(page),
    createdTime: page.created_time,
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
    createdTime: page.created_time,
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
    avatar: files(properties.Avatar)[0],
    heroImages: files(properties['Hero Images'])
  }
}

const featuredKinds = new Set<string>(['Project', 'Recipe', 'Link'])

export function mapFeaturedItem(page: PageObjectResponse): FeaturedItem {
  const { properties } = page
  const kind = select(properties.Kind)

  return {
    id: page.id,
    name: text(properties.Name),
    kind: kind && featuredKinds.has(kind) ? (kind as FeaturedKind) : undefined,
    projectIds: relationIds(properties.Project),
    recipeIds: relationIds(properties.Recipe),
    blurb: text(properties.Blurb),
    order: number(properties.Order) ?? Number.MAX_SAFE_INTEGER,
    active: checkbox(properties.Active) ?? false
  }
}
