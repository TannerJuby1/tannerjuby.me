import { Badge, Group, Stack } from '@mantine/core'
import type { ReactNode } from 'react'

import { topicEmoji } from '../../../../lib/covers/covers'
import { cookbookPath } from '../../../../lib/notion/slug'
import { writeFilters } from '../../../../lib/cookbook/cookbook'
import {
  formatMinutes,
  type ScalableSection
} from '../../../../lib/recipes/display'
import { safeHttpsUrl } from '../../../../lib/safe-url'
import { PageHeader } from '../../../shared/primitives/PageHeader'
import { EmojiTile } from '../../../shared/primitives/EmojiTile'
import { CoverBanner } from '../../../shared/primitives/CoverBanner'
import { OutLinkButton } from '../../../shared/primitives/OutLinkButton'
import { LinkAnchor } from '../../../shared/primitives/LinkAnchor'
import { CookMode } from '../CookMode'
import { RecipeFact } from '../RecipeFact'
import { RecipeIngredients } from '../RecipeIngredients'

export type RecipePageRecipe = {
  slug: string
  title: string
  overview: string
  icon?: string
  // the stable `/media/page/...` path, when the recipe has a Notion cover
  cover?: string
  types: string[]
  tags: string[]
  servings?: number
  totalMinutes?: number
  sourceUrl?: string
  originalAuthor?: string
}

type RecipePageProps = {
  recipe: RecipePageRecipe
  sections: ScalableSection[]
  // the instructions, already rendered
  children?: ReactNode
}

const filterPath = (filters: { types?: string[]; tags?: string[] }) =>
  `${cookbookPath}?${writeFilters({ q: '', types: [], tags: [], authors: [], ...filters })}`

export function RecipePage({ recipe, sections, children }: RecipePageProps) {
  const sourceUrl = safeHttpsUrl(recipe.sourceUrl)

  const facts = (
    <>
      {recipe.totalMinutes ? (
        <RecipeFact label='Total time'>
          {formatMinutes(recipe.totalMinutes)}
        </RecipeFact>
      ) : null}
      {recipe.originalAuthor ? (
        <RecipeFact label='From'>{recipe.originalAuthor}</RecipeFact>
      ) : null}
      {sourceUrl && (
        <OutLinkButton href={sourceUrl} size='compact-sm'>
          Source ↗
        </OutLinkButton>
      )}
    </>
  )

  return (
    <Stack gap='lg'>
      <LinkAnchor href={cookbookPath} fw={600}>
        ← Back to cookbook
      </LinkAnchor>
      <CoverBanner cover={recipe.cover} />
      <Stack gap='xs'>
        <PageHeader
          title={recipe.title}
          subtitle={recipe.overview || undefined}
          leading={
            recipe.cover ? undefined : (
              <EmojiTile
                slug={recipe.slug}
                emoji={
                  recipe.icon ??
                  topicEmoji([...recipe.types, ...recipe.tags], recipe.title)
                }
              />
            )
          }
        />
        {(recipe.types.length > 0 || recipe.tags.length > 0) && (
          <Group gap={6}>
            {recipe.types.map((type) => (
              <LinkAnchor
                key={`type-${type}`}
                href={filterPath({ types: [type] })}
                underline='never'
              >
                <Badge variant='light' color='cyan' size='sm'>
                  {type}
                </Badge>
              </LinkAnchor>
            ))}
            {recipe.tags.map((tag) => (
              <LinkAnchor
                key={`tag-${tag}`}
                href={filterPath({ tags: [tag] })}
                underline='never'
              >
                <Badge variant='light' size='sm'>
                  {tag}
                </Badge>
              </LinkAnchor>
            ))}
          </Group>
        )}
      </Stack>
      <RecipeIngredients
        sections={sections}
        servings={recipe.servings}
        facts={facts}
        cookMode={<CookMode />}
      >
        {children}
      </RecipeIngredients>
    </Stack>
  )
}
