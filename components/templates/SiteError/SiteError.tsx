import { Button, Container, Stack, Text, Title } from '@mantine/core'

type SiteErrorProps = { retry: () => void }

export function SiteError({ retry }: SiteErrorProps) {
  return (
    <Container size='sm' py={96}>
      <Stack gap='md' align='flex-start'>
        <Title order={1}>Something went wrong</Title>
        <Text c='dimmed'>
          The page could not be loaded. Try again in a moment.
        </Text>
        <Button onClick={retry}>Try again</Button>
      </Stack>
    </Container>
  )
}
