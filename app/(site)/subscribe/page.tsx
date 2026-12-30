import type { Metadata } from 'next'

import { PageContainer } from '@/components/shared/primitives/PageContainer'
import { SubscribePage } from '@/components/modules/subscribe/SubscribePage'
import { feedPath, feedSite } from '@/lib/feed/feed'
import { buildPageMetadata } from '@/lib/metadata/metadata'

export const metadata: Metadata = buildPageMetadata({
  title: 'Subscribe',
  description: 'Follow new recipes and projects with RSS.',
  path: '/subscribe'
})

// Nothing here changes between builds, so the page is fully static.
export default function SubscribeRoute() {
  return (
    <PageContainer py='xl'>
      <SubscribePage feedUrl={`${feedSite}${feedPath}`} />
    </PageContainer>
  )
}
