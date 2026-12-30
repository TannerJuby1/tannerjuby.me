import { Anchor, Box, Stack } from '@mantine/core'
import type { ReactNode } from 'react'

import { SiteFooter } from '../../modules/home/SiteFooter'
import { SiteHeader } from '../../modules/home/SiteHeader'
import classes from './SiteShell.module.scss'

type SiteShellProps = {
  children: ReactNode
  year: number
  githubUrl?: string
  linkedinUrl?: string
}

export function SiteShell({
  children,
  year,
  githubUrl,
  linkedinUrl
}: SiteShellProps) {
  return (
    <Stack gap={0} mih='100dvh' className={classes.shell}>
      <Anchor href='#main' className={classes.skip}>
        Skip to content
      </Anchor>
      <SiteHeader />
      {/* Mantine has no main landmark component; tabIndex lets the skip link move focus here */}
      <Box
        component='main'
        id='main'
        tabIndex={-1}
        flex={1}
        className={classes.main}
      >
        {children}
      </Box>
      <SiteFooter year={year} githubUrl={githubUrl} linkedinUrl={linkedinUrl} />
    </Stack>
  )
}
