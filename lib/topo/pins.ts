import { cabinPosition } from './cabin.ts'
import type { TopoPlaceId } from './topo.ts'

// The few named places drawn as pins on each page's terrain: peaks, passes and
// ski areas, in the central part of the map so a `cover` crop keeps them. The
// pins are drawn at build time into public/topo/<place>-pins.svg by
// scripts/topo/pins.mjs; nothing here runs in the browser.
//
// Where the data comes from (public domain or CC0, so no credit is required):
// - names and coordinates of summits: USGS GNIS (The National Map Gazetteer,
//   public domain); of passes and ski areas: Wikidata (CC0);
// - elevations: Wikidata `elevation above sea level` (CC0), in metres, only where
//   the item has one.
// scripts/topo/verify-pins.mjs checks every pin against the terrain tiles the
// map is drawn from: a stated elevation must be within 60 m of the highest
// terrain within 300 m (the terrain at the point, for a pass), and a summit with
// no stated elevation must sit on a terrain high point.
export type TopoPin = {
  name: string
  kind: 'peak' | 'pass' | 'ski' | 'place'
  lat: number
  lon: number
  elevationM?: number
  // where the name and coordinates come from
  source: string
  // where the elevation comes from (required with an elevation)
  elevationSource?: string
}

const bardPeak: TopoPin = {
  name: 'Bard Peak',
  kind: 'peak',
  lat: 39.7203,
  lon: -105.804,
  elevationM: 4160,
  source: 'Wikidata Q4860046',
  elevationSource: 'Wikidata Q4860046'
}

const jamesPeak: TopoPin = {
  name: 'James Peak',
  kind: 'peak',
  lat: 39.8519,
  lon: -105.6903,
  elevationM: 4058,
  source: 'Wikidata Q8527843',
  elevationSource: 'Wikidata Q8527843'
}

const berthoudPass: TopoPin = {
  name: 'Berthoud Pass',
  kind: 'pass',
  lat: 39.7978,
  lon: -105.777,
  elevationM: 3446,
  source: 'Wikidata Q828162',
  elevationSource: 'Wikidata Q828162'
}

const winterParkResort: TopoPin = {
  name: 'Winter Park Resort',
  kind: 'ski',
  lat: 39.8869,
  lon: -105.762,
  source: 'Wikidata Q3569405'
}

// The lowest elevation a pin on each map can plausibly have (the Rockies maps sit
// above 1,800 m; the Black Hills reach from about 950 to 2,200 m).
export const placeMinElevationM = {
  'berthoud-pass': 1800,
  'park-range': 1800,
  'snowy-range': 1800,
  loveland: 1800,
  'winter-park': 1800,
  'black-hills': 900
} satisfies Record<TopoPlaceId, number>

export const topoPins = {
  'black-hills': [
    {
      name: 'Terry Peak',
      kind: 'peak',
      lat: 44.3276,
      lon: -103.8357,
      source: 'USGS GNIS 1265393'
    },
    {
      name: 'Deadwood',
      kind: 'place',
      lat: 44.3767,
      lon: -103.7292,
      elevationM: 1381,
      source: 'Wikidata Q262483',
      elevationSource: 'Wikidata Q262483'
    },
    {
      name: 'Crow Peak',
      kind: 'peak',
      lat: 44.4704,
      lon: -103.963,
      source: 'USGS GNIS 1261513'
    },
    {
      name: 'Old Baldy Mountain',
      kind: 'peak',
      lat: 44.3618,
      lon: -104.0142,
      source: 'USGS GNIS 1262166'
    },
    // a private place: only a displaced position is kept (see cabin.ts)
    ...(cabinPosition
      ? [
          {
            name: 'The Cabin',
            kind: 'place' as const,
            ...cabinPosition,
            source: 'owner-provided, coarsened'
          }
        ]
      : [])
  ],
  'berthoud-pass': [
    berthoudPass,
    bardPeak,
    jamesPeak,
    winterParkResort,
    {
      name: 'Jones Pass',
      kind: 'pass',
      lat: 39.7736,
      lon: -105.889,
      elevationM: 3796,
      source: 'Wikidata Q14684666',
      elevationSource: 'Wikidata Q14684666'
    }
  ],
  loveland: [
    {
      name: 'Loveland Ski Area',
      kind: 'ski',
      lat: 39.68,
      lon: -105.897,
      source: 'Wikidata Q6692179'
    },
    {
      name: 'Grays Peak',
      kind: 'peak',
      lat: 39.6339,
      lon: -105.8175,
      elevationM: 4350,
      source: 'Wikidata Q740336',
      elevationSource: 'Wikidata Q740336'
    },
    bardPeak,
    {
      name: 'Ptarmigan Peak',
      kind: 'peak',
      lat: 39.6908,
      lon: -106.026,
      elevationM: 3811,
      source: 'Wikidata Q14685069',
      elevationSource: 'Wikidata Q14685069'
    }
  ],
  'winter-park': [
    winterParkResort,
    jamesPeak,
    {
      name: 'Eldora Mountain Resort',
      kind: 'ski',
      lat: 39.9375,
      lon: -105.584,
      source: 'Wikidata Q5354079'
    },
    berthoudPass
  ],
  'park-range': [
    {
      name: 'Mount Zirkel',
      kind: 'peak',
      lat: 40.8312,
      lon: -106.6632,
      elevationM: 3712,
      source: 'USGS GNIS 170419',
      elevationSource: 'Wikidata Q6924808'
    },
    {
      name: 'Lost Ranger Peak',
      kind: 'peak',
      lat: 40.6904,
      lon: -106.6723,
      source: 'USGS GNIS 172318'
    },
    {
      name: 'Buck Mountain',
      kind: 'peak',
      lat: 40.8678,
      lon: -106.739,
      source: 'USGS GNIS 201880'
    },
    {
      name: 'Farwell Mountain',
      kind: 'peak',
      lat: 40.8241,
      lon: -106.8489,
      source: 'USGS GNIS 170496'
    },
    {
      name: 'Sheep Mountain',
      kind: 'peak',
      lat: 40.7715,
      lon: -106.5078,
      source: 'USGS GNIS 201931'
    }
  ],
  'snowy-range': [
    {
      name: 'Medicine Bow Peak',
      kind: 'peak',
      lat: 41.3603,
      lon: -106.3177,
      elevationM: 3663,
      source: 'USGS GNIS 1591448',
      elevationSource: 'Wikidata Q8522292'
    },
    {
      name: 'Snowy Range Ski Area',
      kind: 'ski',
      lat: 41.3412,
      lon: -106.183,
      source: 'Wikidata Q7548753'
    },
    {
      name: 'Rock Creek Knoll',
      kind: 'peak',
      lat: 41.4046,
      lon: -106.2395,
      source: 'USGS GNIS 1602589'
    },
    {
      name: 'Windy Hill',
      kind: 'peak',
      lat: 41.4422,
      lon: -106.3122,
      source: 'USGS GNIS 1604243'
    },
    {
      name: 'Kennaday Peak',
      kind: 'peak',
      lat: 41.4524,
      lon: -106.518,
      source: 'USGS GNIS 1600694'
    }
  ]
} satisfies Record<TopoPlaceId, TopoPin[]>

export function pinsForPlace(id: TopoPlaceId): TopoPin[] {
  return topoPins[id]
}

const feetPerMetre = 3.28084

// Feet, to the nearest 10 (a label, not a survey), with a thousands separator.
export function formatElevation(metres: number): string {
  const feet = Math.round((metres * feetPerMetre) / 10) * 10

  return `${feet.toLocaleString('en-US')} FT`
}

// "MT. ZIRKEL 12,180 FT": short, upper case, the elevation only when known.
export function pinLabel(pin: TopoPin): string {
  const name = pin.name.replace(/^Mount /, 'Mt. ').toUpperCase()

  return pin.elevationM === undefined
    ? name
    : `${name} ${formatElevation(pin.elevationM)}`
}
