import { Button, Stack } from '@mantine/core'

import { PageContainer } from '../../shared/primitives/PageContainer'
import { PageHeader } from '../../shared/primitives/PageHeader'

type SiteErrorProps = { retry: () => void }

export function SiteError({ retry }: SiteErrorProps) {
  return (
    <PageContainer py={96}>
      <Stack gap='md' align='flex-start'>
        <PageHeader
          title='Something went wrong'
          subtitle='The page could not be loaded. Try again in a moment.'
        />
        <Button onClick={retry}>Try again</Button>
      </Stack>
    </PageContainer>
  )
}
