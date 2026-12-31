import { findEdition } from '@/lib/pdf/editions'
import { pdfResponse } from '@/lib/pdf/route'

// Built from the cached Notion reads, so regeneration happens when the cache
// refreshes, not per download. Literals, so Next can read them.
export const dynamic = 'force-static'
export const revalidate = 3600
export const maxDuration = 300

export const GET = () => pdfResponse(findEdition('grandma'))
