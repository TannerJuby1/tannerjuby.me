import { Anchor, Badge, Group, Stack, Text, Title } from '@mantine/core'
import type { ReactNode } from 'react'

import { cookbookPath } from '../../../../lib/notion/slug'
import { writeFilters } from '../../../../lib/cookbook/cookbook'
import {
  formatMinutes,
  type ScalableSection
} from '../../../../lib/recipes/display'
import { safeHttpsUrl } from '../../../../lib/safe-url'
import { LinkAnchor } from '../../../shared/primitives/LinkAnchor'
import { CookMode } from '../CookMode'
import { RecipeFact } from '../RecipeFact'
import { RecipeIngredients } from '../RecipeIngredients'

export type RecipePageRecipe = {
  title: string
  overview: string
  icon?: string
  tags: string[]
  servings?: number
  totalMinutes?: number
  sourceUrl?: string
}

type RecipePageProps = {
  recipe: RecipePageRecipe
  sections: ScalableSection[]
  // the instructions, already rendered
  children?: ReactNode
}

const tagPath = (tag: string) =>
  `${cookbookPath}?${writeFilters({ q: '', tags: [tag] })}`

export function RecipePage({ recipe, sections, children }: RecipePageProps) {
  const sourceUrl = safeHttpsUrl(recipe.sourceUrl)

  const facts = (
    <>
      {recipe.totalMinutes ? (
        <RecipeFact label='Total time'>
          {formatMinutes(recipe.totalMinutes)}
        </RecipeFact>
      ) : null}
      {sourceUrl && (
        <Anchor
          href={sourceUrl}
          target='_blank'
          rel='noopener noreferrer'
          fw={600}
        >
          Source ↗
        </Anchor>
      )}
    </>
  )

  return (
    <Stack gap='lg'>
      <LinkAnchor href={cookbookPath} fw={600}>
        ← Back to cookbook
      </LinkAnchor>
      <Stack gap='xs'>
        <Group gap='sm' wrap='nowrap' align='center'>
          {recipe.icon && (
            <Text fz={40} lh={1} aria-hidden='true'>
              {recipe.icon}
            </Text>
          )}
          <Title order={1}>{recipe.title}</Title>
        </Group>
        {recipe.overview && (
          <Text c='dimmed' fz='lg'>
            {recipe.overview}
          </Text>
        )}
        {recipe.tags.length > 0 && (
          <Group gap={6}>
            {recipe.tags.map((tag) => (
              <LinkAnchor key={tag} href={tagPath(tag)} underline='never'>
                <Badge variant='outline' color='gray' size='sm'>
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
