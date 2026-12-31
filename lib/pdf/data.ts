import 'server-only'

import {
  getClient,
  getIngredients,
  getRecipeBody,
  getRecipeLines,
  getRecipes
} from '../notion/data'
import { coverSignature, resolvePageCover } from '../notion/media'
import { mediaResponse } from '../notion/media-response'
import type { EditionSource } from './load.ts'

// The cover goes through the same checks as the /media/page route: a signed
// cover target, the Notion host allowlist, no redirect, the size cap. The signed
// URL lives only inside these two calls and is never kept.
async function coverBytes(recipeId: string) {
  const target = await resolvePageCover(
    getClient(),
    recipeId,
    coverSignature(recipeId)
  )
  const response = await mediaResponse(target)

  if (
    !response.ok ||
    !response.headers.get('Content-Type')?.startsWith('image/')
  ) {
    await response.body?.cancel()
    return undefined
  }

  return new Uint8Array(await response.arrayBuffer())
}

// The site's cached reads (hourly, or when a webhook refreshes the tag), so a
// download never reads Notion on its own.
export const notionSource: EditionSource = {
  getRecipes,
  getRecipeLines,
  getIngredients,
  getBody: getRecipeBody,
  getCoverBytes: coverBytes
}
