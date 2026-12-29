'use client'

// A client leaf: Mantine's `component` prop takes `Link`, a function a server component cannot pass
import { Button, type ButtonProps } from '@mantine/core'
import Link from 'next/link'
import type { ReactNode } from 'react'

type LinkButtonProps = ButtonProps & { href: string; children: ReactNode }

export function LinkButton({ href, children, ...props }: LinkButtonProps) {
  return (
    <Button component={Link} href={href} {...props}>
      {children}
    </Button>
  )
}
