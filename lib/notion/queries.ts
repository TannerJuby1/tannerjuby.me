import {
  type Client,
  collectAllDataSourceRows,
  isFullDataSource,
  isFullPage
} from '@notionhq/client'

import type {
  FeaturedItem,
  PortfolioItem,
  Recipe,
  SiteSettings
} from './types.ts'
import {
  isPublished,
  mapFeaturedItem,
  mapPortfolioItem,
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

const newestFirst = (a: { createdTime: string }, b: { createdTime: string }) =>
  b.createdTime.localeCompare(a.createdTime)

export async function fetchRecipes(
  client: NotionReader,
  dataSourceId: string
): Promise<Recipe[]> {
  const pages = await readPages(client, dataSourceId, [
    'Name',
    'Overview',
    'Tags',
    'Slug',
    'Published'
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
    'Slug',
    'Published'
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
    'Avatar',
    'Hero Images'
  ])
  const [main] = pages

  if (!main) {
    throw new Error(`Site Settings data source ${dataSourceId} has no entries`)
  }

  return mapSiteSettings(main)
}

export async function fetchFeaturedItems(
  client: NotionReader,
  dataSourceId: string
): Promise<FeaturedItem[]> {
  const pages = await readPages(client, dataSourceId, [
    'Name',
    'Kind',
    'Project',
    'Recipe',
    'Blurb',
    'Order',
    'Active'
  ])

  return pages
    .map(mapFeaturedItem)
    .filter((item) => item.active)
    .sort((a, b) => a.order - b.order)
}
