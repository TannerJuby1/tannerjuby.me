import { Anchor, Box, Group, Text } from '@mantine/core'

import { PageContainer } from '../../../shared/primitives/PageContainer'
import { LinkAnchor } from '../../../shared/primitives/LinkAnchor'

type SiteFooterProps = {
  year: number
  githubUrl?: string
  linkedinUrl?: string
}

export function SiteFooter({ year, githubUrl, linkedinUrl }: SiteFooterProps) {
  return (
    <Box component='footer' py='xl'>
      <PageContainer>
        <Group justify='space-between'>
          <Text size='sm' c='dimmed'>
            © {year} Tanner Juby
          </Text>
          <Group gap='lg'>
            {githubUrl && (
              <Anchor
                href={githubUrl}
                size='sm'
                target='_blank'
                rel='noopener noreferrer'
              >
                GitHub
              </Anchor>
            )}
            {linkedinUrl && (
              <Anchor
                href={linkedinUrl}
                size='sm'
                target='_blank'
                rel='noopener noreferrer'
              >
                LinkedIn
              </Anchor>
            )}
            {/* the page that explains RSS; the feed itself is at /feed */}
            <LinkAnchor href='/subscribe' size='sm'>
              RSS
            </LinkAnchor>
          </Group>
        </Group>
      </PageContainer>
    </Box>
  )
}
