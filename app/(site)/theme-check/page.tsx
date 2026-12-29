import {
  Button,
  Card,
  Code,
  ColorSwatch,
  Container,
  Group,
  SimpleGrid,
  Stack,
  Text,
  Title
} from '@mantine/core'
import type { Metadata } from 'next'

// Throwaway page for checking the theme in a browser; deleted in step 7
export const metadata: Metadata = {
  title: 'Theme check',
  robots: { index: false, follow: false }
}

const swatches = [
  { name: 'mint 4 (dark accent)', color: 'var(--mantine-color-mint-4)' },
  { name: 'mint 7 (light accent)', color: 'var(--mantine-color-mint-7)' },
  { name: 'cyan 4', color: 'var(--mantine-color-cyan-4)' },
  { name: 'cyan 7', color: 'var(--mantine-color-cyan-7)' },
  { name: 'ember 4 (burnt orange)', color: 'var(--mantine-color-ember-4)' },
  { name: 'ember 7', color: 'var(--mantine-color-ember-7)' },
  { name: 'dark 6 (surface)', color: 'var(--mantine-color-dark-6)' },
  { name: 'dark 7 (background)', color: 'var(--mantine-color-dark-7)' }
]

export default function ThemeCheckPage() {
  return (
    <Container size='md' py='xl'>
      <Stack gap='xl'>
        <Stack gap='xs'>
          <Title order={1}>Theme check</Title>
          <Text c='dimmed'>
            Throwaway page. Switch light and dark to check both palettes.
          </Text>
        </Stack>

        <Stack gap='xs'>
          <Title order={2}>Heading level two</Title>
          <Title order={3}>Heading level three</Title>
          <Text>
            Body text in Space Grotesk. <Code>Monospace in JetBrains Mono</Code>
          </Text>
        </Stack>

        <Group>
          <Button>Filled</Button>
          <Button variant='light'>Light</Button>
          <Button variant='outline'>Outline</Button>
          <Button variant='subtle'>Subtle</Button>
          <Button color='cyan'>Cyan</Button>
          <Button color='ember'>Ember</Button>
        </Group>

        <Card withBorder padding='lg'>
          <Stack gap='xs'>
            <Title order={3}>A card</Title>
            <Text c='dimmed'>
              Surface color, border and radius from the theme.
            </Text>
            <Group>
              <Button size='xs'>Action</Button>
            </Group>
          </Stack>
        </Card>

        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          {swatches.map((swatch) => (
            <Group key={swatch.name} wrap='nowrap'>
              <ColorSwatch color={swatch.color} size={32} />
              <Text size='sm'>{swatch.name}</Text>
            </Group>
          ))}
        </SimpleGrid>
      </Stack>
    </Container>
  )
}
