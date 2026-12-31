import 'server-only'

import { renderToBuffer } from '@react-pdf/renderer'

import type { PdfModel, RenderResult } from './build.ts'
import { CookbookDocument } from './CookbookDocument.tsx'

// The layout the renderer reports once the pages are laid out: the document's
// children are its (split) pages, each still carrying the `id` given to it.
// `_INTERNAL__LAYOUT__DATA_` is react-pdf's own name for it, hence the pinned
// version (4.9.2) and the test that fails if the shape ever changes.
type Layout = { children: Array<{ props?: { id?: string } }> }

export function startPages(layout: Layout): Map<string, number> {
  const pageOf = new Map<string, number>()

  layout.children.forEach((page, index) => {
    const id = page.props?.id

    // A recipe that runs on keeps its id on every page: the first one counts.
    if (id && !pageOf.has(id)) {
      pageOf.set(id, index + 1)
    }
  })

  return pageOf
}

export async function renderCookbook(model: PdfModel): Promise<RenderResult> {
  let layout: Layout | undefined

  const buffer = await renderToBuffer(
    <CookbookDocument
      model={model}
      onRender={(params) => {
        layout = (params as { _INTERNAL__LAYOUT__DATA_?: Layout })
          ._INTERNAL__LAYOUT__DATA_
      }}
    />
  )

  if (!layout) {
    throw new Error('react-pdf did not report its layout')
  }

  return {
    bytes: new Uint8Array(buffer),
    pageOf: startPages(layout),
    pages: layout.children.length
  }
}
