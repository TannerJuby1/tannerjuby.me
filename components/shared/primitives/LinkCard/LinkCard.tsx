'use client'

// A client leaf: Mantine's `component` prop takes `Link`, a function a server component cannot pass
import { Card, type CardProps } from '@mantine/core'
import Link from 'next/link'
import type { ReactNode } from 'react'

type LinkCardProps = CardProps & { href: string; children: ReactNode }

export function LinkCard({ href, children, ...props }: LinkCardProps) {
  return (
    <Card component={Link} href={href} withBorder padding='lg' {...props}>
      {children}
    </Card>
  )
}
