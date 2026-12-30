import type { Metadata } from 'next'

import { PageContainer } from '@/components/shared/primitives/PageContainer'
import { SubscribePage } from '@/components/modules/subscribe/SubscribePage'
import { feedPath, feedSite } from '@/lib/feed/feed'

export const metadata: Metadata = {
  title: 'Subscribe',
  description: 'Follow new recipes and projects with RSS.'
}

// Nothing here changes between builds, so the page is fully static.
export default function SubscribeRoute() {
  return (
    <PageContainer py='xl'>
      <SubscribePage feedUrl={`${feedSite}${feedPath}`} />
    </PageContainer>
  )
}
