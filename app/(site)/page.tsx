import { FeaturedRecipes } from '@/components/modules/home/FeaturedRecipes'
import { FeaturedWork } from '@/components/modules/home/FeaturedWork'
import { Hero } from '@/components/modules/home/Hero'
import { ResumeCard } from '@/components/modules/home/ResumeCard'
import { author } from '@/lib/config'
import { selectFeatured } from '@/lib/home/featured'
import {
  getPortfolioItems,
  getRecipes,
  getSiteSettings
} from '@/lib/notion/data'

// Same window as getSiteSettings (half an hour), so the signed image URLs in it
// are replaced before they expire. Must be a literal for Next to read it.
export const revalidate = 1800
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
      <Hero
        headline={settings.headline}
        subheadline={settings.subheadline}
        location={settings.location}
        currently={settings.currently}
        avatar={
          settings.avatar && {
            src: settings.avatar.url,
            alt: `Portrait of ${author}`
          }
        }
        // decorative photos: the headline already says what the page is about
        images={settings.heroImages.map((image) => ({
          src: image.url,
          alt: ''
        }))}
      />
      <FeaturedWork items={selectFeatured(portfolioItems, featuredLimit)} />
      <FeaturedRecipes items={selectFeatured(recipes, featuredLimit)} />
      <ResumeCard
        title={settings.title}
        summary={settings.summary}
        openToWork={settings.openToWork}
      />
    </>
  )
}
