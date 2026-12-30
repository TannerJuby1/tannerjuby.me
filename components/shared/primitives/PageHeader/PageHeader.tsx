import { Flex, Stack, Text, Title } from '@mantine/core'
import type { ReactNode } from 'react'

type PageHeaderProps = {
  title: string
  subtitle?: string
  // something before the title, such as a recipe's emoji tile
  leading?: ReactNode
}

// The top of every inner page: the h1 and its sub heading. The h1 size is the
// theme's (theme.headings.sizes.h1), so it is the same on every page; the sub
// heading is one size too. Only the home hero, a display headline, is exempt.
export function PageHeader({ title, subtitle, leading }: PageHeaderProps) {
  return (
    <Stack gap='xs'>
      <Flex
        direction={{ base: 'column', sm: 'row' }}
        align={{ base: 'flex-start', sm: 'center' }}
        gap='md'
      >
        {leading}
        <Title order={1}>{title}</Title>
      </Flex>
      {subtitle && (
        <Text c='dimmed' fz='lg'>
          {subtitle}
        </Text>
      )}
    </Stack>
  )
}
