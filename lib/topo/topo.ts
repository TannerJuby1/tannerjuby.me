// Which terrain each page draws, and which procedural tile a card gets.
// Pure: no I/O, so it is tested without Next.

export type TopoPage =
  | 'home'
  | 'portfolio'
  | 'cookbook'
  | 'resume'
  | 'recipe'
  | 'project'

export type TopoPlaceId =
  | 'berthoud-pass'
  | 'park-range'
  | 'snowy-range'
  | 'loveland'
  | 'winter-park'
  | 'black-hills'

export type TopoPlace = {
  // the terrain file `/topo/<id>.svg`
  id: TopoPlaceId
  name: string
  lat: number
  lon: number
}

// The places the terrain files show (scripts/design/step13/terrain.mjs made
// them): each is centred on these coordinates.
const placeTable = {
  'berthoud-pass': {
    name: 'Berthoud Pass',
    lat: 39.8,
    lon: -105.78
  },
  'park-range': {
    name: 'Park Range / Mt. Zirkel',
    lat: 40.79,
    lon: -106.66
  },
  'snowy-range': {
    name: 'Snowy Range / Medicine Bow Peak',
    lat: 41.36,
    lon: -106.32
  },
  loveland: { name: 'Loveland Ski Area', lat: 39.68, lon: -105.9 },
  'winter-park': { name: 'Winter Park', lat: 39.89, lon: -105.76 },
  'black-hills': { name: 'Black Hills, SD', lat: 44.4, lon: -103.85 }
} satisfies Record<TopoPlaceId, Omit<TopoPlace, 'id'>>

// The page-to-place map: change a place here and nowhere else.
const places = {
  home: 'berthoud-pass',
  portfolio: 'park-range',
  cookbook: 'snowy-range',
  resume: 'loveland',
  recipe: 'black-hills',
  project: 'winter-park'
} satisfies Record<TopoPage, keyof typeof placeTable>

// Every place, for the build script that draws their pins.
export const topoPlaceList: TopoPlace[] = (
  Object.keys(placeTable) as TopoPlaceId[]
).map((id) => ({ id, ...placeTable[id] }))

export function topoPlaceFor(page: TopoPage): TopoPlace {
  const id = places[page]

  return { id, ...placeTable[id] }
}

export function topoSrc(page: TopoPage): string {
  return `/topo/${places[page]}.svg`
}

// "Berthoud Pass · 39.80°N 105.78°W"
export function formatCaption({ name, lat, lon }: TopoPlace): string {
  const part = (value: number, positive: string, negative: string) =>
    `${Math.abs(value).toFixed(2)}°${value >= 0 ? positive : negative}`

  return `${name} · ${part(lat, 'N', 'S')} ${part(lon, 'E', 'W')}`
}

// The terrain files' size (their viewBox): scripts/design/step13/terrain.mjs
// crops 1024 x 576 px of zoom-11 Web Mercator tiles around the place and
// averages 2 x 2.
export const mapSize = { width: 512, height: 288 }

// The terrain files' geometry, shared with the scripts that draw them.
export const mapCrop = {
  zoom: 11,
  width: 1024,
  height: 576,
  downsample: 2
}

const { zoom, width: cropWidth, height: cropHeight, downsample } = mapCrop
const worldPixels = 256 * 2 ** zoom

// The same math as the generator: a point's pixel in the whole zoom-11 world.
export function worldPixel(lat: number, lon: number): [number, number] {
  const sine = Math.sin((lat * Math.PI) / 180)

  return [
    ((lon + 180) / 360) * worldPixels,
    (0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)) * worldPixels
  ]
}

export type MapPoint = { x: number; y: number }

// Where a latitude and longitude fall on a place's terrain file, in its viewBox
// units (x to the right, y down, so north is up). Only as exact as the files:
// the crop starts on a whole pixel and the contours are smoothed.
export function pinPosition(
  place: Pick<TopoPlace, 'lat' | 'lon'>,
  lat: number,
  lon: number
): MapPoint {
  const [cx, cy] = worldPixel(place.lat, place.lon)
  const x0 = Math.round(cx - cropWidth / 2)
  const y0 = Math.round(cy - cropHeight / 2)
  const [px, py] = worldPixel(lat, lon)

  return { x: (px - x0) / downsample, y: (py - y0) / downsample }
}

// scripts/topo/tiles.mjs writes this many tiles to public/topo/tiles.
export const topoTileCount = 16

export type TopoTile = {
  src: string
  // background offset in percent, and whether to mirror the tile
  x: number
  y: number
  flip: boolean
}

// FNV-1a over the slug's characters: the same slug always gets the same tile,
// and different slugs spread over the pool. Changing this reshuffles every card.
export function slugHash(text: string): number {
  let value = 2166136261

  for (let index = 0; index < text.length; index++) {
    value = Math.imul(value ^ text.charCodeAt(index), 16777619) >>> 0
  }

  return value
}

export function topoTileFor(slug: string): TopoTile {
  const value = slugHash(slug)
  const index = value % topoTileCount

  return {
    src: `/topo/tiles/tile-${String(index).padStart(2, '0')}.svg`,
    x: (value >>> 8) % 101,
    y: (value >>> 16) % 101,
    flip: ((value >>> 24) & 1) === 1
  }
}
