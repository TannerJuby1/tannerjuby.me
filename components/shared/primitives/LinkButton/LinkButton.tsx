'use client'

// A client leaf: Mantine's `component` prop takes `Link`, a function a server component cannot pass
import { Button, type ButtonProps } from '@mantine/core'
import Link from 'next/link'
import type { ReactNode } from 'react'

// primary: the green filled button. secondary: orange outline. link: cyan outline.
type Tone = 'primary' | 'secondary' | 'link'

const toneProps = {
  primary: {},
  secondary: { variant: 'outline', color: 'ember' },
  link: { variant: 'outline', color: 'cyan' }
} satisfies Record<Tone, ButtonProps>

type LinkButtonProps = ButtonProps & {
  href: string
  children: ReactNode
  tone?: Tone
}

export function LinkButton({
  href,
  children,
  tone = 'primary',
  ...props
}: LinkButtonProps) {
  return (
    <Button component={Link} href={href} {...toneProps[tone]} {...props}>
      {children}
    </Button>
  )
}
