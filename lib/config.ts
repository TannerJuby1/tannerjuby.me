/**
 * Site-wide app configuration.
 *
 * This file pulls from the root "site.config.ts" as well as environment variables
 * for optional depenencies.
 */
import type PostHog from 'posthog-js-lite'

import {
  getEnv,
  getRequiredSiteConfig,
  getSiteConfig
} from './get-config-value'

export const environment = process.env.NODE_ENV || 'development'
export const isDev = environment === 'development'

// general site config
export const name: string = getRequiredSiteConfig('name')
export const author: string = getRequiredSiteConfig('author')
export const domain: string = getRequiredSiteConfig('domain')
export const description: string = getSiteConfig('description', 'Notion Blog')

// social accounts
export const twitter: string | undefined = getSiteConfig('twitter')
export const github: string | undefined = getSiteConfig('github')
export const linkedin: string | undefined = getSiteConfig('linkedin')

export const notionDataSources = {
  cookbook: getRequiredSiteConfig<string>('cookbookDataSourceId'),
  portfolio: getRequiredSiteConfig<string>('portfolioDataSourceId'),
  siteSettings: getRequiredSiteConfig<string>('siteSettingsDataSourceId'),
  ingredients: getRequiredSiteConfig<string>('ingredientsDataSourceId'),
  recipeIngredients: getRequiredSiteConfig<string>(
    'recipeIngredientsDataSourceId'
  ),
  resumeEntries: getRequiredSiteConfig<string>('resumeEntriesDataSourceId'),
  skillGroups: getRequiredSiteConfig<string>('skillGroupsDataSourceId')
}

const port = getEnv('PORT', '3000')
export const host = isDev ? `http://localhost:${port}` : `https://${domain}`

export const fathomId = isDev ? undefined : process.env.NEXT_PUBLIC_FATHOM_ID
export const fathomConfig = fathomId
  ? {
      excludedDomains: ['localhost', 'localhost:3000']
    }
  : undefined

export const posthogId = process.env.NEXT_PUBLIC_POSTHOG_ID
export const posthogConfig = {
  host: 'https://app.posthog.com'
} satisfies NonNullable<ConstructorParameters<typeof PostHog>[1]>
