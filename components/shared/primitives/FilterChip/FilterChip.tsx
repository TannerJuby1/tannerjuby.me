'use client'

import { Chip, type ChipProps } from '@mantine/core'

import classes from './FilterChip.module.scss'

// A chip inside a `Chip.Group`. In dark mode it has a visible green fill and,
// when chosen, solid mint with dark ink; light mode is Mantine's outline chip.
export function FilterChip(props: ChipProps) {
  return (
    <Chip
      variant='outline'
      classNames={{ root: classes.root, label: classes.label }}
      {...props}
    />
  )
}
