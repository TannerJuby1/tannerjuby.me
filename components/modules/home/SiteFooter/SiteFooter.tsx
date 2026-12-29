import { Anchor, Box, Container, Group, Text } from '@mantine/core'

type SiteFooterProps = {
  year: number
  githubUrl?: string
  linkedinUrl?: string
}

export function SiteFooter({ year, githubUrl, linkedinUrl }: SiteFooterProps) {
  return (
    <Box component='footer' py='xl'>
      <Container size='lg'>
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
            {/* a feed route, not a page: a plain anchor avoids a client-side navigation to XML */}
            <Anchor href='/feed' size='sm'>
              RSS
            </Anchor>
          </Group>
        </Group>
      </Container>
    </Box>
  )
}
