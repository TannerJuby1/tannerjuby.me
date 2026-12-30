'use client'

import {
  Anchor,
  Box,
  Burger,
  Button,
  Drawer,
  Group,
  Stack,
  Text
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import {
  cookbookPath,
  portfolioIndexPath,
  resumePath
} from '../../../../lib/notion/slug'
import { PageContainer } from '../../../shared/primitives/PageContainer'
import { ThemeToggle } from '../../../shared/primitives/ThemeToggle'
import classes from './SiteHeader.module.scss'

const links = [
  { label: 'Resume', href: resumePath },
  { label: 'Portfolio', href: portfolioIndexPath },
  { label: 'Cookbook', href: cookbookPath }
]

export function SiteHeader() {
  const pathname = usePathname()
  const [opened, { toggle, close }] = useDisclosure(false)

  const isCurrent = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`)

  return (
    <Box component='header' className={classes.header}>
      <PageContainer h='var(--site-header-height, 76px)'>
        <Group h='100%' justify='space-between' wrap='nowrap'>
          <Anchor component={Link} href='/' underline='never' c='inherit'>
            <Group gap='sm' wrap='nowrap'>
              <Box
                bg='var(--mantine-primary-color-filled)'
                c='var(--mantine-primary-color-contrast)'
                w={34}
                h={34}
                bdrs='sm'
                fw={700}
                ff='monospace'
                lh='34px'
                ta='center'
              >
                TJ
              </Box>
              <Text fw={700} size='lg'>
                tanner
                <Text span c='dimmed' inherit>
                  .juby
                </Text>
              </Text>
            </Group>
          </Anchor>

          <Group gap='xs' wrap='nowrap'>
            <Group component='nav' aria-label='Main' gap={4} visibleFrom='sm'>
              {links.map((link) => (
                <Button
                  key={link.href}
                  component={Link}
                  href={link.href}
                  variant={isCurrent(link.href) ? 'light' : 'subtle'}
                  color={isCurrent(link.href) ? undefined : 'gray'}
                  radius='xl'
                  aria-current={isCurrent(link.href) ? 'page' : undefined}
                >
                  {link.label}
                </Button>
              ))}
            </Group>
            <ThemeToggle />
            <Burger
              opened={opened}
              onClick={toggle}
              hiddenFrom='sm'
              size='sm'
              aria-label={opened ? 'Close menu' : 'Open menu'}
            />
          </Group>
        </Group>
      </PageContainer>

      <Drawer
        opened={opened}
        onClose={close}
        position='right'
        size='xs'
        title='Menu'
      >
        <Stack component='nav' aria-label='Mobile' gap='xs'>
          {links.map((link) => (
            <Button
              key={link.href}
              component={Link}
              href={link.href}
              variant={isCurrent(link.href) ? 'light' : 'subtle'}
              color={isCurrent(link.href) ? undefined : 'gray'}
              justify='flex-start'
              aria-current={isCurrent(link.href) ? 'page' : undefined}
              onClick={close}
            >
              {link.label}
            </Button>
          ))}
        </Stack>
      </Drawer>
    </Box>
  )
}
