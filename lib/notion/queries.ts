import {
  type Client,
  collectAllDataSourceRows,
  isFullDataSource,
  isFullPage
} from '@notionhq/client'

import type {
  Ingredient,
  PortfolioItem,
  Recipe,
  RecipeLine,
  ResumeEntry,
  SiteSettings,
  SkillGroup
} from './types.ts'
import {
  coverImageProperty,
  isPublished,
  mapIngredient,
  mapPortfolioItem,
  mapRecipeLine,
  mapResumeEntry,
  mapSkillGroup,
  mapRecipe,
  mapSiteSettings
} from './properties.ts'

type NotionReader = Pick<Client, 'dataSources'>

// Since API version 2026-12-01 a query returns only each page's title unless
// `filter_properties` lists the others. `Slug` and `Published` are optional
// columns, so ask only for properties the data source actually has.
async function readPages(
  client: NotionReader,
  dataSourceId: string,
  wanted: string[]
) {
  const dataSource = await client.dataSources.retrieve({
    data_source_id: dataSourceId
  })
  const present = isFullDataSource(dataSource)
    ? new Set(Object.keys(dataSource.properties))
    : new Set<string>()

  const rows = await collectAllDataSourceRows(client, {
    data_source_id: dataSourceId,
    filter_properties: wanted.filter((name) => present.has(name))
  })

  return rows.filter(isFullPage).filter(isPublished)
}

const newestFirst = (a: { dateAdded: string }, b: { dateAdded: string }) =>
  b.dateAdded.localeCompare(a.dateAdded)

export async function fetchRecipes(
  client: NotionReader,
  dataSourceId: string
): Promise<Recipe[]> {
  const pages = await readPages(client, dataSourceId, [
    'Name',
    'Overview',
    'Type',
    'Tags',
    'Servings',
    'Yield',
    'Total time (min)',
    'Source URL',
    'Original Author',
    coverImageProperty,
    'Slug',
    'Published',
    'Featured',
    'Date added'
  ])

  return pages.map(mapRecipe).sort(newestFirst)
}

export async function fetchPortfolioItems(
  client: NotionReader,
  dataSourceId: string
): Promise<PortfolioItem[]> {
  const pages = await readPages(client, dataSourceId, [
    'Name',
    'Type',
    'Tags',
    'Timeline',
    'Project',
    'Project URL',
    'Summary',
    coverImageProperty,
    'Slug',
    'Published',
    'Featured',
    'Date added'
  ])

  return pages.map(mapPortfolioItem).sort(newestFirst)
}

export async function fetchSiteSettings(
  client: NotionReader,
  dataSourceId: string
): Promise<SiteSettings> {
  const pages = await readPages(client, dataSourceId, [
    'Name',
    'Headline',
    'Subheadline',
    'Location',
    'Currently',
    'Email',
    'GitHub',
    'LinkedIn',
    'Open to work',
    'Title',
    'Summary',
    'Phone',
    'Resume PDF',
    'Avatar',
    'Hero Images'
  ])
  const [main] = pages

  if (!main) {
    throw new Error(`Site Settings data source ${dataSourceId} has no entries`)
  }

  return mapSiteSettings(main)
}

// Just the images, for the media route: it needs a fresh signed URL, not the
// whole row.
export async function fetchSiteImages(
  client: NotionReader,
  dataSourceId: string
): Promise<Pick<SiteSettings, 'avatar' | 'heroImages'>> {
  const [main] = await readPages(client, dataSourceId, [
    'Avatar',
    'Hero Images'
  ])

  if (!main) {
    throw new Error(`Site Settings data source ${dataSourceId} has no entries`)
  }

  const { avatar, heroImages } = mapSiteSettings(main)

  return { avatar, heroImages }
}

export async function fetchIngredients(
  client: NotionReader,
  dataSourceId: string
): Promise<Ingredient[]> {
  const pages = await readPages(client, dataSourceId, [
    'Name',
    'Category',
    'Aliases',
    'Type of'
  ])

  return pages.map(mapIngredient).sort((a, b) => a.name.localeCompare(b.name))
}

export async function fetchRecipeLines(
  client: NotionReader,
  dataSourceId: string
): Promise<RecipeLine[]> {
  const pages = await readPages(client, dataSourceId, [
    'Name',
    'Recipe',
    'Ingredient',
    'Group',
    'Order',
    'Quantity',
    'Quantity max',
    'Unit',
    'Grams',
    'Grams max',
    'Measure',
    'Variant',
    'Note',
    'Scales',
    'Alternative',
    'Raw'
  ])

  return pages.map(mapRecipeLine)
}

export async function fetchResumeEntries(
  client: NotionReader,
  dataSourceId: string
): Promise<ResumeEntry[]> {
  const pages = await readPages(client, dataSourceId, [
    'Role',
    'Kind',
    'Company',
    'Location',
    'Start',
    'End',
    'Role note',
    'Link to portfolio',
    'Order',
    'Published'
  ])

  return pages.map(mapResumeEntry).sort((a, b) => a.order - b.order)
}

export async function fetchSkillGroups(
  client: NotionReader,
  dataSourceId: string
): Promise<SkillGroup[]> {
  const pages = await readPages(client, dataSourceId, [
    'Group',
    'Items',
    'Order'
  ])

  return pages.map(mapSkillGroup).sort((a, b) => a.order - b.order)
}
