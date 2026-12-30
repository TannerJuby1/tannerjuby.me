import type { Metadata } from 'next'

import { FeaturedRecipes } from '@/components/modules/home/FeaturedRecipes'
import { FeaturedWork } from '@/components/modules/home/FeaturedWork'
import { Hero } from '@/components/modules/home/Hero'
import { ResumeCard } from '@/components/modules/home/ResumeCard'
import { TopoBackground } from '@/components/shared/primitives/TopoBackground'
import { author, description, name } from '@/lib/config'
import { selectFeatured } from '@/lib/home/featured'
import { buildPageMetadata } from '@/lib/metadata/metadata'
import {
  getPortfolioItems,
  getRecipes,
  getSiteSettings
} from '@/lib/notion/data'
import { coverSrc } from '@/lib/notion/media'

export const metadata: Metadata = buildPageMetadata({
  title: name,
  description,
  path: '/'
})

// One hour, like the cached Notion reads. The page holds only stable
// `/media/site/...` image paths, never signed Notion URLs, so it can live this
// long. Must be a literal for Next to read it.
export const revalidate = 3600
// Use the maximum duration allowed by the Vercel Hobby plan.
export const maxDuration = 60

const featuredLimit = 3

export default async function HomePage() {
  const [settings, recipes, portfolioItems] = await Promise.all([
    getSiteSettings(),
    getRecipes(),
    getPortfolioItems()
  ])

  return (
    <>
      <TopoBackground page='home' />
      <TopoBackground page='home' variant='hero' />
      <Hero
        headline={settings.headline}
        subheadline={settings.subheadline}
        location={settings.location}
        currently={settings.currently}
        avatar={
          settings.avatar && {
            src: '/media/site/avatar',
            alt: `Portrait of ${author}`
          }
        }
        // decorative photos: the headline already says what the page is about
        images={settings.heroImages.map((_image, index) => ({
          src: `/media/site/hero/${index}`,
          alt: ''
        }))}
      />
      <FeaturedWork
        items={selectFeatured(portfolioItems, featuredLimit).map((item) => ({
          ...item,
          cover: coverSrc(item)
        }))}
      />
      <FeaturedRecipes
        items={selectFeatured(recipes, featuredLimit).map((item) => ({
          ...item,
          cover: coverSrc(item)
        }))}
      />
      <ResumeCard
        title={settings.title}
        summary={settings.summary}
        openToWork={settings.openToWork}
      />
    </>
  )
}
