'use client'

// A client leaf: Mantine's `component` prop takes `Link`, a function a server component cannot pass
import { Anchor, type AnchorProps } from '@mantine/core'
import Link from 'next/link'
import type { ReactNode } from 'react'

type LinkAnchorProps = AnchorProps & { href: string; children: ReactNode }

export function LinkAnchor({ href, children, ...props }: LinkAnchorProps) {
  return (
    <Anchor component={Link} href={href} {...props}>
      {children}
    </Anchor>
  )
}
