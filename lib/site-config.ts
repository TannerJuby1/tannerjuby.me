export interface SiteConfig {
  name: string
  domain: string
  author: string
  description?: string

  twitter?: string
  github?: string
  linkedin?: string

  // Notion data sources read through the official API
  cookbookDataSourceId?: string
  portfolioDataSourceId?: string
  siteSettingsDataSourceId?: string
  ingredientsDataSourceId?: string
  recipeIngredientsDataSourceId?: string
  resumeEntriesDataSourceId?: string
  skillGroupsDataSourceId?: string
}

export const siteConfig = (config: SiteConfig): SiteConfig => {
  return config
}
