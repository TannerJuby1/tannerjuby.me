'use client'

// A client leaf: Mantine's `component` prop takes `Link`, a function a server component cannot pass
import { Anchor, type AnchorProps } from '@mantine/core'
import Link from 'next/link'
import type { ReactNode } from 'react'

// primary: the green link colour. secondary: orange. link: cyan.
type Tone = 'primary' | 'secondary' | 'link'

const toneProps = {
  primary: {},
  secondary: { c: 'ember' },
  link: { c: 'cyan' }
} satisfies Record<Tone, AnchorProps>

type LinkAnchorProps = AnchorProps & {
  href: string
  children: ReactNode
  tone?: Tone
}

export function LinkAnchor({
  href,
  children,
  tone = 'primary',
  ...props
}: LinkAnchorProps) {
  return (
    <Anchor component={Link} href={href} {...toneProps[tone]} {...props}>
      {children}
    </Anchor>
  )
}
