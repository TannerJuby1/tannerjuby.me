import {
  type Client,
  collectAllDataSourceRows,
  isFullDataSource,
  isFullPage
} from '@notionhq/client'

import type { PortfolioItem, Recipe, SiteSettings } from './types.ts'
import {
  isPublished,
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

const newestFirst = (a: { dateAdded: string }, b: { dateAdded: string }) =>
  b.dateAdded.localeCompare(a.dateAdded)

export async function fetchRecipes(
  client: NotionReader,
  dataSourceId: string
): Promise<Recipe[]> {
  const pages = await readPages(client, dataSourceId, [
    'Name',
    'Overview',
    'Tags',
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
    'Avatar',
    'Hero Images'
  ])
  const [main] = pages

  if (!main) {
    throw new Error(`Site Settings data source ${dataSourceId} has no entries`)
  }

  return mapSiteSettings(main)
}
