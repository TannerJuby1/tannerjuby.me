import { Stack, Text } from '@mantine/core'
import type { ReactNode } from 'react'

type RecipeFactProps = { label: string; children: ReactNode }

// One labelled value in the facts row ("Serves 12").
export function RecipeFact({ label, children }: RecipeFactProps) {
  return (
    <Stack gap={0}>
      <Text fz='sm' c='dimmed'>
        {label}
      </Text>
      <Text fw={600}>{children}</Text>
    </Stack>
  )
}
