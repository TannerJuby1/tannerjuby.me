'use client'

import { Box, TableOfContents, Text } from '@mantine/core'
import { useEffect, useRef, useState } from 'react'

import type { HeadingInfo } from '../../../../lib/notion/headings'
import { tocOffset } from '../../../../lib/portfolio/portfolio'
import classes from './ProjectToc.module.scss'

// The page body the scroll spy watches (the headings the renderer gave ids to).
const bodySelector = '#project-body :is(h2, h3, h4, h5)'
type ProjectTocProps = { headings: HeadingInfo[] }

// "On this page": a link to each heading of the project body, with the one being
// read marked. Wide screens only; the list comes from the server, so it is in
// the first HTML, and the spy takes over once the page has loaded.
export function ProjectToc({ headings }: ProjectTocProps) {
  const nav = useRef<HTMLElement>(null)
  // A heading counts as the current one just below the sticky header, so the
  // offset comes from the header's own height (a CSS variable on the shell), read
  // once the page is in the browser; until then the 76px default.
  const [offset, setOffset] = useState(() => tocOffset(''))

  useEffect(() => {
    if (nav.current) {
      setOffset(
        tocOffset(
          getComputedStyle(nav.current).getPropertyValue('--site-header-height')
        )
      )
    }
  }, [])

  return (
    <Box
      ref={nav}
      component='nav'
      aria-label='On this page'
      visibleFrom='md'
      className={classes.toc}
    >
      <Text fw={600} fz='sm' mb='xs'>
        On this page
      </Text>
      <TableOfContents
        variant='none'
        size='sm'
        scrollSpyOptions={{ selector: bodySelector, offset }}
        initialData={headings.map(({ id, level, text }) => ({
          id,
          value: text,
          depth: level + 1,
          getNode: () => document.getElementById(id) as HTMLElement
        }))}
        minDepthToOffset={2}
        depthOffset='1rem'
        classNames={{ root: classes.list, control: classes.control }}
        getControlProps={({ active, data }) => ({
          component: 'a',
          href: `#${data.id}`,
          children: data.value,
          'aria-current': active ? 'location' : undefined
        })}
      />
    </Box>
  )
}
