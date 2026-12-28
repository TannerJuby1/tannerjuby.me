// Plain data the site renders. Nothing here depends on the Notion SDK types.

export interface NotionImage {
  name: string
  // Notion-hosted files are signed and expire (about an hour); external URLs do not.
  url: string
  expiresAt?: string
  isExternal: boolean
}

export interface Recipe {
  id: string
  title: string
  slug: string
  overview: string
  tags: string[]
  coverUrl?: string
  icon?: string
  featured: boolean
  // `Date added` when set, otherwise the page creation date (YYYY-MM-DD).
  dateAdded: string
  lastEditedTime: string
}

export interface PortfolioItem {
  id: string
  title: string
  slug: string
  types: string[]
  tags: string[]
  timeline: string
  project: string
  projectUrl?: string
  summary: string
  featured: boolean
  dateAdded: string
  lastEditedTime: string
}

export interface SiteSettings {
  id: string
  headline: string
  subheadline: string
  location: string
  currently: string
  email?: string
  github?: string
  linkedin?: string
  openToWork: boolean
  avatar?: NotionImage
  heroImages: NotionImage[]
}
