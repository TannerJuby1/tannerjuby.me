// Where "The Cabin" is drawn on the Black Hills map: a developer-chosen display
// position, rounded to 3 decimals, and nothing more. It was written once by the
// one-off scripts/topo/add-cabin-pin.mjs (`--as-is`); no address is stored, and
// regenerating the maps never changes it. Undefined means the pin is not drawn.
export const cabinPosition: { lat: number; lon: number } | undefined = {
  lat: 44.442,
  lon: -103.901
}
