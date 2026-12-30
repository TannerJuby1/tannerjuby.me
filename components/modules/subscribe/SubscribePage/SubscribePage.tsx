import { Anchor, Group, Stack, Text, TextInput, Title } from '@mantine/core'

import { PageHeader } from '../../../shared/primitives/PageHeader'

type SubscribePageProps = {
  // the absolute address of the feed
  feedUrl: string
}

const readers = [
  { name: 'Feedly', href: 'https://feedly.com' },
  { name: 'NetNewsWire', href: 'https://netnewswire.com' }
]

export function SubscribePage({ feedUrl }: SubscribePageProps) {
  return (
    <Stack gap='lg' maw={640}>
      <PageHeader
        title='Subscribe'
        subtitle='A plain, public way to follow this site.'
      />
      <Stack gap='xs'>
        <Title order={2} fz='xl'>
          What is RSS?
        </Title>
        <Text>
          RSS is a plain, public way to follow a website. Add this site's feed
          to a feed reader and it shows you new posts as they appear, with no
          account here, no email and no tracking.
        </Text>
        <Text c='dimmed'>
          This feed lists new recipes and projects, newest first.
        </Text>
      </Stack>
      <TextInput
        label='Feed address'
        description='Copy this into your feed reader.'
        value={feedUrl}
        readOnly
      />
      <Stack gap='xs'>
        <Title order={2} fz='xl'>
          Pick a reader
        </Title>
        <Group gap='lg'>
          {readers.map((reader) => (
            <Anchor
              key={reader.name}
              href={reader.href}
              target='_blank'
              rel='noopener noreferrer'
              fw={600}
              c='cyan'
            >
              {reader.name}
            </Anchor>
          ))}
        </Group>
      </Stack>
      {/* the feed is XML, not a page: a plain anchor avoids a client-side navigation to it */}
      <Anchor href='/feed' fw={600} c='ember'>
        Open the feed itself →
      </Anchor>
    </Stack>
  )
}
