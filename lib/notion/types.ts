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
  // meal kind (Dinner, Dessert, ...): the `Type` multi-select
  types: string[]
  tags: string[]
  servings?: number
  yield: string
  totalMinutes?: number
  sourceUrl?: string
  // who the recipe comes from: the `Original Author` select, '' when unset
  originalAuthor: string
  // A Notion-hosted page cover exists. The signed URL is never kept: pages use
  // the stable `/media/page/...` path (see media.ts).
  hasCover: boolean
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
  hasCover: boolean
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
  title: string
  summary: string
  phone?: string
  resumePdf?: string
  avatar?: NotionImage
  heroImages: NotionImage[]
}

// One ingredient, once. Variants that change what you buy keep a parent
// (Unsalted butter -> Butter) so "everything with butter" stays answerable.
export interface Ingredient {
  id: string
  name: string
  category: string
  aliases: string[]
  parentId?: string
}

// One ingredient line of one recipe: how much of it this recipe uses.
export interface RecipeLine {
  id: string
  recipeId: string
  ingredientId: string
  group: string
  order: number
  quantity?: number
  quantityMax?: number
  unit?: string
  grams?: number
  gramsMax?: number
  // Lines that scale by weight keep their original measure for the 1x view.
  measure?: string
  // Which kind, reading before the ingredient name: "coarse" + Salt.
  variant: string
  note: string
  // Off for "to taste" and "as needed" lines.
  scales: boolean
  // An option instead of the previous line.
  alternative: boolean
  raw: string
}

export interface ResumeEntry {
  id: string
  kind: 'Work' | 'Education'
  role: string
  company: string
  location: string
  start?: string
  end?: string
  roleNote: string
  linkToPortfolio: boolean
  order: number
}

export interface SkillGroup {
  id: string
  group: string
  items: string[]
  order: number
}
