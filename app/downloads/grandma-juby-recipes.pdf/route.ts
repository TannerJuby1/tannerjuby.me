import { findEdition } from '@/lib/pdf/editions'
import { pdfResponse } from '@/lib/pdf/route'

// Built from the cached Notion reads, so regeneration happens when the cache
// refreshes, not per download. Literals, so Next can read them.
export const dynamic = 'force-static'
export const revalidate = 3600
// 60 is the most Vercel Hobby accepts (300 needs Fluid Compute turned on in
// the project settings): a larger value fails the deployment.
export const maxDuration = 60

export const GET = () => pdfResponse(findEdition('grandma'))
