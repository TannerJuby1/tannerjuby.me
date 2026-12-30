'use client'

import {
  Box,
  Group,
  List,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
  Title
} from '@mantine/core'
import { useState, type ReactNode } from 'react'

import {
  describeSection,
  scaledServings,
  type ScalableSection
} from '../../../../lib/recipes/display'
import { scaleFactors } from '../../../../lib/recipes/scale'
import { SectionHeading } from '../../../shared/primitives/SectionHeading'
import { RecipeFact } from '../RecipeFact'

type RecipeIngredientsProps = {
  sections: ScalableSection[]
  servings?: number
  // time and source, rendered on the server
  facts?: ReactNode
  // the cook mode switch, shown in the sticky bar
  cookMode: ReactNode
  // the instructions column, already rendered
  children?: ReactNode
}

const options = scaleFactors.map((factor) => ({
  value: String(factor),
  label: `${factor}x`
}))

// The scale choice lives here and nowhere else: it is not in the URL.
export function RecipeIngredients({
  sections,
  servings,
  facts,
  cookMode,
  children
}: RecipeIngredientsProps) {
  const [factor, setFactor] = useState(1)
  const scaledSections = sections.map((section) =>
    describeSection(section, factor)
  )

  return (
    <Stack gap='lg'>
      <Group gap='xl'>
        {servings !== undefined && (
          <RecipeFact label='Serves'>
            {scaledServings(servings, factor)}
          </RecipeFact>
        )}
        {facts}
      </Group>
      <Box
        pos='sticky'
        // below the sticky site header (its height is set on the shell)
        top='var(--site-header-height, 0px)'
        // just above the header (z-index 100) so the header's fade does not wash
        // the bar out; it sits below the header, so they never overlap
        style={{ zIndex: 110 }}
        bg='var(--mantine-color-body)'
        py='sm'
        bd='1px solid var(--mantine-color-default-border)'
      >
        <Group gap='xl' px='sm'>
          <Group gap='sm'>
            <Text fz='xs' fw={600} tt='uppercase' c='dimmed'>
              Yield
            </Text>
            <SegmentedControl
              aria-label='Yield'
              data={options}
              value={String(factor)}
              onChange={(value) => setFactor(Number(value))}
            />
          </Group>
          {cookMode}
        </Group>
      </Box>
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing='xl'>
        <Stack gap='md'>
          <SectionHeading>Ingredients</SectionHeading>
          <Box aria-live='polite'>
            {factor !== 1 && (
              <Text fz='xs' tt='uppercase' c='dimmed'>
                Scaled to {factor}x · quantities in accent
              </Text>
            )}
          </Box>
          {scaledSections.map((section, sectionIndex) => (
            <Stack key={sectionIndex} gap='xs'>
              {section.group && (
                <Title order={3} fz='sm' tt='uppercase' c='dimmed'>
                  {section.group}
                </Title>
              )}
              <List listStyleType='none' spacing='xs'>
                {section.lines.map((line, lineIndex) => {
                  // every line with an amount stands out, at 1x as well as scaled
                  const accented = line.scaled && line.lead

                  return (
                    <List.Item key={lineIndex}>
                      {line.alternative && (
                        <Text span c='dimmed'>
                          or{' '}
                        </Text>
                      )}
                      {line.lead && (
                        <>
                          <Text
                            span
                            fw={700}
                            c={accented ? 'mint' : undefined}
                            data-accent={accented ? '' : undefined}
                          >
                            {line.lead}
                          </Text>{' '}
                        </>
                      )}
                      {line.rest}
                    </List.Item>
                  )
                })}
              </List>
            </Stack>
          ))}
          <Box aria-live='polite'>
            {factor !== 1 && (
              <Text fz='sm' c='ember'>
                Cooking times and pan sizes don't scale; check doneness.
              </Text>
            )}
          </Box>
        </Stack>
        <Stack gap='md'>{children}</Stack>
      </SimpleGrid>
    </Stack>
  )
}
