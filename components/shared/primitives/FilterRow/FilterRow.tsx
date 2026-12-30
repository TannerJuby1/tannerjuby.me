import { SimpleGrid } from '@mantine/core'
import type { ReactNode } from 'react'

// The search box and the tags picker of a filter row: two equal columns from sm
// up, stacked below. Mantine's SimpleGrid columns are `minmax(0, 1fr)`, so what
// is typed or picked can make a control taller (pills wrap) but never wider.
export function FilterRow({ children }: { children: ReactNode }) {
  return <SimpleGrid cols={{ base: 1, sm: 2 }}>{children}</SimpleGrid>
}
