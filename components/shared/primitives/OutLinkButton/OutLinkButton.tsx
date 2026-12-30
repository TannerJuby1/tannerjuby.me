import { Button, type ButtonProps } from '@mantine/core'
import type { ReactNode } from 'react'

type OutLinkButtonProps = Omit<
  ButtonProps,
  'component' | 'variant' | 'color'
> & {
  // the caller has already checked it is an https address (safeHttpsUrl)
  href: string
  children: ReactNode
}

// The one style of a button that leaves the site (Open project, Source, Download
// PDF): the bordered orange secondary button, in a new tab, without the opener.
// Links inside text stay plain anchors.
export function OutLinkButton({
  href,
  children,
  ...props
}: OutLinkButtonProps) {
  return (
    <Button
      component='a'
      variant='outline'
      color='ember'
      href={href}
      target='_blank'
      rel='noopener noreferrer'
      {...props}
    >
      {children}
    </Button>
  )
}
