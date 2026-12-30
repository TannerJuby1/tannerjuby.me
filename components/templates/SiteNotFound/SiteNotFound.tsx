import { Group, Stack } from '@mantine/core'

import {
  cookbookPath,
  portfolioIndexPath,
  resumePath
} from '../../../lib/notion/slug'
import { LinkButton } from '../../shared/primitives/LinkButton'
import { PageContainer } from '../../shared/primitives/PageContainer'
import { PageHeader } from '../../shared/primitives/PageHeader'

const sections = [
  { label: 'Resume', href: resumePath },
  { label: 'Portfolio', href: portfolioIndexPath },
  { label: 'Cookbook', href: cookbookPath }
]

export function SiteNotFound() {
  return (
    <PageContainer py={96}>
      <Stack gap='md' align='flex-start'>
        <PageHeader
          title='Page not found'
          subtitle='That page does not exist, or it has moved.'
        />
        <Group gap='sm'>
          <LinkButton href='/'>Go home</LinkButton>
          {sections.map(({ label, href }) => (
            <LinkButton key={href} href={href} tone='link'>
              {label}
            </LinkButton>
          ))}
        </Group>
      </Stack>
    </PageContainer>
  )
}
