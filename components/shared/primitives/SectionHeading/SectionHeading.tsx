import { Title, type TitleOrder } from '@mantine/core'
import type { ReactNode } from 'react'

type SectionHeadingProps = {
  children: ReactNode
  level?: TitleOrder
}

export function SectionHeading({ children, level = 2 }: SectionHeadingProps) {
  return <Title order={level}>{children}</Title>
}
