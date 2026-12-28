import 'server-only'

import { unstable_cache } from 'next/cache'

import { notionDataSources } from '../config'
import { createNotionClient } from './client.ts'
import {
  fetchFeaturedItems,
  fetchPortfolioItems,
  fetchRecipes,
  fetchSiteSettings
} from './queries.ts'

// Tags for on-demand revalidation (see docs/plans/site-redesign.md, step 8).
// `notion` covers everything; the others let a webhook refresh only what changed.
export const notionTags = {
  all: 'notion',
  recipes: 'notion-recipes',
  portfolio: 'notion-portfolio',
  site: 'notion-site'
} as const

// The token is the only secret. It is read lazily so a missing value fails at
// the first Notion read with a clear message instead of when this file loads.
function getClient() {
  const token = process.env.NOTION_TOKEN

  if (!token) {
    throw new Error(
      'NOTION_TOKEN is not set. Create a Notion integration, share the site pages with it, and add the token to .env.local (see .env.example).'
    )
  }

  return createNotionClient(token)
}

// Pages are served from this cache; Notion is read when it is empty, when a
// tag is revalidated, or after the fallback window below.
const hour = 60 * 60

export const getRecipes = unstable_cache(
  () => fetchRecipes(getClient(), notionDataSources.cookbook),
  ['notion-recipes'],
  { tags: [notionTags.all, notionTags.recipes], revalidate: hour }
)

export const getPortfolioItems = unstable_cache(
  () => fetchPortfolioItems(getClient(), notionDataSources.portfolio),
  ['notion-portfolio'],
  { tags: [notionTags.all, notionTags.portfolio], revalidate: hour }
)

// Image URLs inside site settings are signed and expire about an hour after
// Notion issues them, so this entry refreshes sooner than the others.
export const getSiteSettings = unstable_cache(
  () => fetchSiteSettings(getClient(), notionDataSources.siteSettings),
  ['notion-site-settings'],
  { tags: [notionTags.all, notionTags.site], revalidate: hour / 2 }
)

export const getFeaturedItems = unstable_cache(
  () => fetchFeaturedItems(getClient(), notionDataSources.featured),
  ['notion-featured'],
  { tags: [notionTags.all, notionTags.site], revalidate: hour }
)
