import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  nextSlide,
  shouldAutoAdvance,
  slideshowIntervalMs
} from './slideshow.ts'

describe('nextSlide', () => {
  it('moves to the following slide', () => {
    assert.equal(nextSlide(0, 3), 1)
    assert.equal(nextSlide(1, 3), 2)
  })

  it('wraps from the last slide to the first', () => {
    assert.equal(nextSlide(2, 3), 0)
  })

  it('stays on slide 0 when there are no slides or one slide', () => {
    assert.equal(nextSlide(0, 0), 0)
    assert.equal(nextSlide(0, 1), 0)
  })
})

describe('shouldAutoAdvance', () => {
  const playing = { count: 3, paused: false, reducedMotion: false }

  it('advances with 2 or more slides when nothing holds it back', () => {
    assert.equal(shouldAutoAdvance(playing), true)
    assert.equal(shouldAutoAdvance({ ...playing, count: 2 }), true)
  })

  it('does not advance with 0 or 1 slides', () => {
    assert.equal(shouldAutoAdvance({ ...playing, count: 0 }), false)
    assert.equal(shouldAutoAdvance({ ...playing, count: 1 }), false)
  })

  it('does not advance while paused', () => {
    assert.equal(shouldAutoAdvance({ ...playing, paused: true }), false)
  })

  it('does not advance under reduced motion', () => {
    assert.equal(shouldAutoAdvance({ ...playing, reducedMotion: true }), false)
  })
})

describe('slideshowIntervalMs', () => {
  it('is about six seconds', () => {
    assert.equal(slideshowIntervalMs, 6000)
  })
})
