import 'server-only'

import { unstable_cache } from 'next/cache'

import { notionDataSources } from '../config'
import { fetchPageBody, mapBlocks } from './blocks.ts'
import { createNotionClient } from './client.ts'
import { mediaPath } from './media.ts'
import {
  fetchIngredients,
  fetchPortfolioItems,
  fetchRecipeLines,
  fetchRecipes,
  fetchResumeEntries,
  fetchSiteSettings,
  fetchSkillGroups
} from './queries.ts'

// Tags for on-demand revalidation (see docs/plans/redesign/master-plan.md, step 14).
// `notion` covers everything; the others let a webhook refresh only what changed.
export const notionTags = {
  all: 'notion',
  recipes: 'notion-recipes',
  portfolio: 'notion-portfolio',
  resume: 'notion-resume',
  site: 'notion-site'
} as const

// The token is the only secret. It is read lazily so a missing value fails at
// the first Notion read with a clear message instead of when this file loads.
export function getClient() {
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

// A page body, mapped. Images carry a stable `/media/...` path, never a signed
// URL, so this entry can live as long as the page does. Tagged like the parent
// list, so one revalidation refreshes both.
async function readBody(pageId: string) {
  const client = getClient()

  return mapBlocks(await fetchPageBody(client, pageId), (blockId) =>
    mediaPath(blockId)
  )
}

export const getRecipeBody = unstable_cache(readBody, ['notion-recipe-body'], {
  tags: [notionTags.all, notionTags.recipes],
  revalidate: hour
})

export const getPortfolioBody = unstable_cache(
  readBody,
  ['notion-portfolio-body'],
  { tags: [notionTags.all, notionTags.portfolio], revalidate: hour }
)

export const getResumeEntryBody = unstable_cache(
  readBody,
  ['notion-resume-body'],
  { tags: [notionTags.all, notionTags.resume], revalidate: hour }
)

// Image URLs inside this entry are signed and expire, so nothing renders them:
// pages use the stable `/media/site/...` paths instead (see media.ts).
export const getSiteSettings = unstable_cache(
  () => fetchSiteSettings(getClient(), notionDataSources.siteSettings),
  ['notion-site-settings'],
  { tags: [notionTags.all, notionTags.site], revalidate: hour }
)

// Ingredients and the lines that use them change together with recipes, so a
// recipe edit refreshes all three.
export const getIngredients = unstable_cache(
  () => fetchIngredients(getClient(), notionDataSources.ingredients),
  ['notion-ingredients'],
  { tags: [notionTags.all, notionTags.recipes], revalidate: hour }
)

export const getRecipeLines = unstable_cache(
  () => fetchRecipeLines(getClient(), notionDataSources.recipeIngredients),
  ['notion-recipe-lines'],
  { tags: [notionTags.all, notionTags.recipes], revalidate: hour }
)

export const getResumeEntries = unstable_cache(
  () => fetchResumeEntries(getClient(), notionDataSources.resumeEntries),
  ['notion-resume-entries'],
  { tags: [notionTags.all, notionTags.resume], revalidate: hour }
)

export const getSkillGroups = unstable_cache(
  () => fetchSkillGroups(getClient(), notionDataSources.skillGroups),
  ['notion-skill-groups'],
  { tags: [notionTags.all, notionTags.resume], revalidate: hour }
)
