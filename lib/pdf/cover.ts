import { createRequire } from 'node:module'

// Loaded the way the project's tests load it (see lib/topo/displace.test.ts): a
// static `import sharp` makes the type-aware lint rule flag every node:test
// file that reaches this module. Next still traces the package (checked in the
// route's .nft.json), and the build embeds photos.
const sharp = createRequire(import.meta.url)('sharp')

export const coverWidth = 600

// A recipe photo made small for the PDF: turned upright, no larger than
// `maxWidth`, re-encoded as JPEG. sharp copies no metadata unless asked, so
// EXIF (and GPS), ICC, XMP and IPTC are gone from the result.
export async function prepareCover(
  bytes: Uint8Array,
  maxWidth: number
): Promise<{ data: Uint8Array; format: 'jpg' }> {
  const data = await sharp(bytes)
    .rotate()
    .resize({ width: maxWidth, withoutEnlargement: true })
    .jpeg({ quality: 70 })
    .toBuffer()

  return { data, format: 'jpg' }
}

// The prepared photo of a recipe, or undefined: a missing or broken cover
// only costs the picture. Errors are swallowed on purpose; their text can hold
// a signed URL.
export async function fetchCover(
  recipe: { id: string; hasCover: boolean },
  getBytes: (recipeId: string) => Promise<Uint8Array | undefined>
): Promise<Uint8Array | undefined> {
  if (!recipe.hasCover) {
    return undefined
  }

  try {
    const bytes = await getBytes(recipe.id)

    return bytes ? (await prepareCover(bytes, coverWidth)).data : undefined
  } catch {
    return undefined
  }
}
