// How long each hero image stays up before the slideshow moves on.
export const slideshowIntervalMs = 6000

export function nextSlide(current: number, count: number): number {
  return count > 1 ? (current + 1) % count : 0
}

type AutoAdvanceState = {
  count: number
  paused: boolean
  reducedMotion: boolean
}

export function shouldAutoAdvance({
  count,
  paused,
  reducedMotion
}: AutoAdvanceState): boolean {
  return count > 1 && !paused && !reducedMotion
}
