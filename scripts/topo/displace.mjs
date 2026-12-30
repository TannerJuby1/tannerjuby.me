// Pure helpers for the one-off scripts/topo/add-cabin-pin.mjs: move a point a
// random distance (1 to 3 km) in a random direction, so a private place is never
// drawn where it really is.
export const minDisplacementM = 1000
export const maxDisplacementM = 3000

const metresPerDegree = 111_320

// `random` returns a number in [0, 1); the script passes a cryptographic one.
export function drawDisplacement(random) {
  return {
    distanceM:
      minDisplacementM + random() * (maxDisplacementM - minDisplacementM),
    bearing: random() * 360
  }
}

// Bearing in degrees clockwise from north. Flat-earth maths is exact enough for 3 km.
export function displace(lat, lon, distanceM, bearing) {
  const radians = (bearing * Math.PI) / 180

  return {
    lat: lat + (distanceM * Math.cos(radians)) / metresPerDegree,
    lon:
      lon +
      (distanceM * Math.sin(radians)) /
        (metresPerDegree * Math.cos((lat * Math.PI) / 180))
  }
}
