import 'server-only'

import { buildEdition } from './build.ts'
import { prepareCover } from './cover.ts'
import { notionSource } from './data.ts'
import type { Edition } from './editions.ts'
import { loadEditionData } from './load.ts'
import { renderCookbook } from './render.tsx'

const hour = 60 * 60

// One handler for the three cookbook files. An edition nobody qualifies for
// (no recipe by those authors) is a 404, so the file does not exist until it
// has something in it.
export async function pdfResponse(edition: Edition): Promise<Response> {
  const data = await loadEditionData(edition, notionSource)

  if (!data) {
    return new Response('Not found', { status: 404 })
  }

  const { bytes } = await buildEdition(edition, data, {
    render: renderCookbook,
    shrinkCover: async (cover, width) =>
      (await prepareCover(cover, width)).data,
    now: new Date()
  })

  return new Response(Buffer.from(bytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${edition.file}"`,
      'Cache-Control': `public, max-age=${hour}, s-maxage=${hour}, stale-while-revalidate=${hour}`
    }
  })
}
