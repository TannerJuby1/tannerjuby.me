import { siteConfig } from './lib/site-config'

export default siteConfig({
  // basic site info (required)
  name: 'Tanner Juby',
  domain: 'tannerjuby.me',
  author: 'Tanner Juby',

  // open graph metadata (optional)
  description: 'Tanner Juby Portfolio',

  // social usernames (optional)
  twitter: '',
  github: 'TannerJuby1',
  linkedin: 'tanner-juby',

  // Notion data sources (collections) read through the official Notion API.
  // Not secret: the integration token (NOTION_TOKEN) is what grants access.
  cookbookDataSourceId: '444ce5cd-6740-819b-8b9a-000b07034e67',
  portfolioDataSourceId: '444ce5cd-6740-81b6-9c86-000bc3ac2521',
  siteSettingsDataSourceId: '444ce5cd-6740-8108-ae60-000bd76ef221',
  ingredientsDataSourceId: '444ce5cd-6740-8174-8202-000b5f9fdaf0',
  recipeIngredientsDataSourceId: '444ce5cd-6740-814b-9627-000b01644a40',
  resumeEntriesDataSourceId: '444ce5cd-6740-8140-8f6b-000b0693edfb',
  skillGroupsDataSourceId: '444ce5cd-6740-816b-94e9-000bed993ca4'
})
