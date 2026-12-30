// Lists the metadata of every image and SVG under the folders given (default:
// public/topo) and exits 1 if any carries EXIF, GPS, XMP, IPTC, an ICC profile
// or a metadata block:
//   node scripts/topo/check-public-metadata.mjs [folder ...]
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join } from 'node:path'
import { createRequire } from 'node:module'

const sharp = createRequire(import.meta.url)('sharp')
const folders =
  process.argv.length > 2 ? process.argv.slice(2) : ['public/topo']
const images = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.avif',
  '.gif',
  '.svg'
])
const svgMarkers = /<metadata|<\?xpacket|<rdf:|<dc:|<exif|gps/i

function* walk(folder) {
  for (const name of readdirSync(folder).toSorted()) {
    const path = join(folder, name)

    if (statSync(path).isDirectory()) yield* walk(path)
    else if (images.has(extname(name).toLowerCase())) yield path
  }
}

let files = 0
let flagged = 0

for (const folder of folders) {
  for (const path of walk(folder)) {
    const meta = await sharp(path).metadata()
    const found = [
      meta.exif && 'exif',
      meta.xmp && 'xmp',
      meta.iptc && 'iptc',
      meta.icc && 'icc',
      meta.tifftagPhotoshop && 'photoshop',
      extname(path) === '.svg' &&
        svgMarkers.test(readFileSync(path, 'utf8')) &&
        'svg metadata'
    ].filter(Boolean)

    files++
    if (found.length > 0) flagged++
    console.log(
      `${path}: ${meta.format} ${meta.width}x${meta.height}, ` +
        `exif=${meta.exif ? 'yes' : 'no'} xmp=${meta.xmp ? 'yes' : 'no'} ` +
        `iptc=${meta.iptc ? 'yes' : 'no'} icc=${meta.icc ? 'yes' : 'no'}` +
        (found.length > 0 ? `  <-- ${found.join(', ')}` : '')
    )
  }
}

console.log(`${files} files, ${flagged} with metadata`)
process.exit(flagged > 0 ? 1 : 0)
