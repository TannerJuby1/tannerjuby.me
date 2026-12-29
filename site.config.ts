import { siteConfig } from './lib/site-config'

export default siteConfig({
  // the site's root Notion page (required)
  rootNotionPageId: '18bce5cd67408037b46ad9dc1d21f828',

  // if you want to restrict pages to a single notion workspace (optional)
  // (this should be a Notion ID; see the docs for how to extract this)
  rootNotionSpaceId: null,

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
  // mastodon: '#', // optional mastodon profile URL, provides link verification
  // newsletter: '#', // optional newsletter URL
  // youtube: '#', // optional youtube channel name or `channel/UCGbXXXXXXXXXXXXXXXXXXXXXX`

  // default notion icon and cover images for site-wide consistency (optional)
  // page-specific values will override these site-wide defaults
  defaultPageIcon: null,
  defaultPageCover: null,
  defaultPageCoverPosition: 0.5,

  // whether or not to enable support for LQIP preview images (optional)
  isPreviewImageSupportEnabled: true,

  // whether or not redis is enabled for caching generated preview images (optional)
  // NOTE: if you enable redis, you need to set the `REDIS_HOST` and `REDIS_PASSWORD`
  // environment variables. see the readme for more info
  isRedisEnabled: false,

  // Notion data sources (collections) read through the official Notion API.
  // Not secret: the integration token (NOTION_TOKEN) is what grants access.
  cookbookDataSourceId: '444ce5cd-6740-819b-8b9a-000b07034e67',
  portfolioDataSourceId: '444ce5cd-6740-81b6-9c86-000bc3ac2521',
  siteSettingsDataSourceId: '444ce5cd-6740-8108-ae60-000bd76ef221',
  ingredientsDataSourceId: '444ce5cd-6740-8174-8202-000b5f9fdaf0',
  recipeIngredientsDataSourceId: '444ce5cd-6740-814b-9627-000b01644a40',
  resumeEntriesDataSourceId: '444ce5cd-6740-8140-8f6b-000b0693edfb',
  skillGroupsDataSourceId: '444ce5cd-6740-816b-94e9-000bed993ca4',

  // map of notion page IDs to URL paths (optional)
  // any pages defined here will override their default URL paths
  // example:
  //
  // pageUrlOverrides: {
  //   '/foo': '067dd719a912471ea9a3ac10710e7fdf',
  //   '/bar': '0be6efce9daf42688f65c76b89f8eb27'
  // }
  pageUrlOverrides: null,

  // whether to use the default notion navigation style or a custom one with links to
  // important pages. To use `navigationLinks`, set `navigationStyle` to `custom`.
  navigationStyle: 'custom',
  navigationLinks: [
    {
      title: 'Resume',
      pageId: '18fce5cd674080e6a1b0ca8232a5e341'
    },
    {
      title: 'Portfolio',
      pageId: '18fce5cd674080c5b3eaf8b7bd63b85e'
    },
    {
      title: 'Cookbook',
      pageId: '18fce5cd67408091ae06f3afb3fcc73d'
    }
  ]
})
